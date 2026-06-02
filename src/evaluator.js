// evaluator.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// El Evaluador es el nucleo del interprete. Recorre el AST nodo a nodo
// (tree-walking) y ejecuta cada uno segun su tipo.
//
// Operaciones soportadas:
//   Aritmetica  : + - * / % ^ (y prefijo -)
//   Comparacion : == != < <= > >=
//   Logica      : and or ! (NOT)
//   Strings     : + (concatenacion), == !=
//   Control     : if/elseif/else, while, for, break, continue, return
//   Variables   : let, identificadores
//   Funciones   : definicion, llamada, closures, recursion
//   Salida      : print

const ast = require('./ast');
const {
    ObjectType,
    DFInteger, DFFloat, DFBoolean, DFString, DFNull,
    DFFunction, ReturnValue, DFError,
    TRUE, FALSE, NULL_OBJ, BREAK_SIGNAL, CONTINUE_SIGNAL,
} = require('./object_system');
const { newEnclosedEnvironment } = require('./environment');


// --------------------------------------------------------------------------
// Funcion principal de evaluacion
// --------------------------------------------------------------------------

// Punto de entrada del evaluador.
// Recibe un nodo del AST y el entorno de ejecucion actual.
// Retorna un objeto del sistema de tipos (DFInteger, DFString, etc.)
function evaluate(node, env) {

    // Nodo raiz
    if (node instanceof ast.Program)
        return _evalProgram(node, env);

    // Sentencias
    if (node instanceof ast.ExpressionStatement)
        return evaluate(node.expression, env);

    if (node instanceof ast.BlockStatement)
        return _evalBlockStatement(node, env);

    if (node instanceof ast.LetStatement)
        return _evalLetStatement(node, env);

    if (node instanceof ast.ReturnStatement)
        return _evalReturnStatement(node, env);

    if (node instanceof ast.PrintStatement)
        return _evalPrintStatement(node, env);

    if (node instanceof ast.WhileStatement)
        return _evalWhileStatement(node, env);

    if (node instanceof ast.ForStatement)
        return _evalForStatement(node, env);

    if (node instanceof ast.BreakStatement)
        return BREAK_SIGNAL;

    if (node instanceof ast.ContinueStatement)
        return CONTINUE_SIGNAL;

    // Literales
    if (node instanceof ast.IntegerLiteral)
        return new DFInteger(node.value);

    if (node instanceof ast.FloatLiteral)
        return new DFFloat(node.value);

    if (node instanceof ast.StringLiteral)
        return new DFString(node.value);

    if (node instanceof ast.BooleanLiteral)
        return node.value ? TRUE : FALSE;

    // Expresiones compuestas
    if (node instanceof ast.PrefixExpression) {
        const right = evaluate(node.right, env);
        if (_isError(right)) return right;
        return _evalPrefixExpression(node.operator, right);
    }

    if (node instanceof ast.InfixExpression) {
        const left = evaluate(node.left, env);
        if (_isError(left)) return left;
        const right = evaluate(node.right, env);
        if (_isError(right)) return right;
        return _evalInfixExpression(node.operator, left, right);
    }

    if (node instanceof ast.IfExpression)
        return _evalIfExpression(node, env);

    // Identificadores
    if (node instanceof ast.Identifier)
        return _evalIdentifier(node, env);

    // Funciones
    if (node instanceof ast.FunctionLiteral)
        return new DFFunction(node.parameters, node.body, env, node.name);

    if (node instanceof ast.CallExpression)
        return _evalCallExpression(node, env);

    return _newError(`nodo no soportado: ${node.constructor.name}`);
}


// --------------------------------------------------------------------------
// Handlers de sentencias
// --------------------------------------------------------------------------

// Evalua todas las sentencias del programa.
// Si encuentra un return, devuelve el valor real (sin envoltorio).
// Si hay un error, lo propaga inmediatamente.
function _evalProgram(program, env) {
    let result = NULL_OBJ;

    for (const stmt of program.statements) {
        result = evaluate(stmt, env);
        if (result instanceof ReturnValue) return result.value;
        if (result instanceof DFError)     return result;
    }

    return result;
}

// Evalua las sentencias de un bloque.
// A diferencia de _evalProgram, NO desenvuelve ReturnValue:
// lo deja pasar para que la funcion llamadora lo capture.
function _evalBlockStatement(block, env) {
    let result = NULL_OBJ;

    for (const stmt of block.statements) {
        result = evaluate(stmt, env);

        if (result !== null) {
            const t = result.type;
            if (t === ObjectType.RETURN ||
                t === ObjectType.ERROR  ||
                t === ObjectType.BREAK  ||
                t === ObjectType.CONTINUE) {
                return result;
            }
        }
    }

    return result;
}

// let <nombre> = <expresion>;
// Evalua la expresion y la guarda en el entorno actual.
function _evalLetStatement(node, env) {
    const value = evaluate(node.value, env);
    if (_isError(value)) return value;
    env.set(node.name.value, value);
    return NULL_OBJ;
}

// return <expresion>;
// Envuelve el valor en ReturnValue para que se propague por el call stack.
function _evalReturnStatement(node, env) {
    const value = evaluate(node.returnValue, env);
    if (_isError(value)) return value;
    return new ReturnValue(value);
}

// print(<expresion>);
// Imprime el resultado en stdout y retorna null.
function _evalPrintStatement(node, env) {
    const value = evaluate(node.value, env);
    if (_isError(value)) return value;
    console.log(value.inspect());
    return NULL_OBJ;
}

// while (<condicion>) { <cuerpo> }
// Evalua la condicion en cada iteracion.
// break  -> sale del bucle
// continue -> salta al inicio de la siguiente iteracion
// return / error -> se propagan hacia arriba
function _evalWhileStatement(node, env) {
    while (true) {
        const condition = evaluate(node.condition, env);
        if (_isError(condition)) return condition;
        if (!_isTruthy(condition)) break;

        const result = evaluate(node.body, env);

        if (result instanceof DFError)     return result;
        if (result instanceof ReturnValue) return result;
        if (result.type === ObjectType.BREAK) return NULL_OBJ;
        // continue: vuelve al inicio del while sin hacer nada mas
    }

    return NULL_OBJ;
}

// for (<init>; <condicion>; <update>) { <cuerpo> }
function _evalForStatement(node, env) {
    if (node.init !== null) {
        const initResult = evaluate(node.init, env);
        if (_isError(initResult)) return initResult;
    }

    while (true) {
        if (node.condition !== null) {
            const condition = evaluate(node.condition, env);
            if (_isError(condition)) return condition;
            if (!_isTruthy(condition)) break;
        }

        const result = evaluate(node.body, env);

        if (result instanceof DFError)     return result;
        if (result instanceof ReturnValue) return result;
        if (result.type === ObjectType.BREAK) return NULL_OBJ;
        // continue: ejecuta el update y vuelve a evaluar la condicion

        if (node.update !== null) {
            const updateResult = evaluate(node.update, env);
            if (_isError(updateResult)) return updateResult;
        }
    }

    return NULL_OBJ;
}


// --------------------------------------------------------------------------
// Handlers de expresiones
// --------------------------------------------------------------------------

// Busca el valor de una variable en el entorno.
// Si no existe, retorna un error descriptivo.
function _evalIdentifier(node, env) {
    const value = env.get(node.value);
    if (value === null) {
        return _newError(`variable no definida: '${node.value}'`);
    }
    return value;
}

// if (cond) { } elseif (c) { } else { }
function _evalIfExpression(node, env) {
    const condition = evaluate(node.condition, env);
    if (_isError(condition)) return condition;

    if (_isTruthy(condition)) return evaluate(node.consequence, env);

    for (const alt of node.alternatives) {
        const altCondVal = evaluate(alt.condition, env);
        if (_isError(altCondVal)) return altCondVal;
        if (_isTruthy(altCondVal)) return evaluate(alt.block, env);
    }

    if (node.elseBlock !== null) return evaluate(node.elseBlock, env);

    return NULL_OBJ;
}

// Llamada a funcion: funcion(arg1, arg2)
function _evalCallExpression(node, env) {
    const func = evaluate(node.func, env);
    if (_isError(func)) return func;

    if (!(func instanceof DFFunction)) {
        return _newError(`'${node.func}' no es una funcion, es ${func.type}`);
    }

    const args = _evalExpressions(node.arguments, env);
    if (args.length === 1 && _isError(args[0])) return args[0];

    if (args.length !== func.parameters.length) {
        return _newError(
            `numero de argumentos incorrecto: esperados ${func.parameters.length}, recibidos ${args.length}`
        );
    }

    const funcEnv = _extendFunctionEnv(func, args);
    const evaluated = evaluate(func.body, funcEnv);
    return _unwrapReturnValue(evaluated);
}

// Evalua una lista de expresiones (argumentos de una llamada).
// Si alguna produce error, retorna inmediatamente ese error.
function _evalExpressions(expressions, env) {
    const result = [];
    for (const expr of expressions) {
        const evaluated = evaluate(expr, env);
        if (_isError(evaluated)) return [evaluated];
        result.push(evaluated);
    }
    return result;
}

// Crea un entorno hijo con los parametros enlazados a los argumentos.
function _extendFunctionEnv(func, args) {
    const env = newEnclosedEnvironment(func.env);
    func.parameters.forEach((param, i) => {
        env.set(param.value, args[i]);
    });
    return env;
}

// Desenvuelve un ReturnValue para que no burbujee mas alla de la funcion.
function _unwrapReturnValue(obj) {
    if (obj instanceof ReturnValue) return obj.value;
    return obj;
}


// --------------------------------------------------------------------------
// Operadores prefijos
// --------------------------------------------------------------------------

function _evalPrefixExpression(operator, right) {
    if (operator === '!') return _evalBangOperator(right);
    if (operator === '-') return _evalMinusPrefixOperator(right);
    return _newError(`operador prefijo desconocido: '${operator}'`);
}

// ! aplica negacion logica basada en truthiness
function _evalBangOperator(right) {
    return _isTruthy(right) ? FALSE : TRUE;
}

// - cambia el signo de un numero
function _evalMinusPrefixOperator(right) {
    if (right instanceof DFInteger) return new DFInteger(-right.value);
    if (right instanceof DFFloat)   return new DFFloat(-right.value);
    return _newError(`operador '-' no soportado para ${right.type}`);
}


// --------------------------------------------------------------------------
// Operadores infijos
// --------------------------------------------------------------------------

function _evalInfixExpression(operator, left, right) {
    // Ambos enteros
    if (left instanceof DFInteger && right instanceof DFInteger) {
        return _evalIntegerInfix(operator, left, right);
    }

    // Aritmetica flotante (incluye mezcla int/float)
    if ((left instanceof DFInteger || left instanceof DFFloat) &&
        (right instanceof DFInteger || right instanceof DFFloat)) {
        return _evalFloatInfix(operator, left.value, right.value);
    }

    // Logicos
    if (operator === 'and') return _nativeBool(_isTruthy(left) && _isTruthy(right));
    if (operator === 'or')  return _nativeBool(_isTruthy(left) || _isTruthy(right));

    // Igualdad para cualquier tipo
    if (operator === '==') return _nativeBool(_objectsAreEqual(left, right));
    if (operator === '!=') return _nativeBool(!_objectsAreEqual(left, right));

    // Strings
    if (left instanceof DFString && right instanceof DFString) {
        return _evalStringInfix(operator, left, right);
    }

    if (left.type !== right.type) {
        return _newError(`tipos incompatibles: ${left.type} ${operator} ${right.type}`);
    }

    return _newError(`operador '${operator}' no soportado entre ${left.type} y ${right.type}`);
}

function _evalIntegerInfix(operator, left, right) {
    const lv = left.value;
    const rv = right.value;

    switch (operator) {
        case '+':  return new DFInteger(lv + rv);
        case '-':  return new DFInteger(lv - rv);
        case '*':  return new DFInteger(lv * rv);
        case '/':
            if (rv === 0) return _newError('division por cero');
            return (lv % rv === 0)
                ? new DFInteger(lv / rv)
                : new DFFloat(lv / rv);
        case '%':
            if (rv === 0) return _newError('modulo por cero');
            return new DFInteger(lv % rv);
        case '^':
            return (rv >= 0)
                ? new DFInteger(Math.pow(lv, rv))
                : new DFFloat(Math.pow(lv, rv));
        case '==': return _nativeBool(lv === rv);
        case '!=': return _nativeBool(lv !== rv);
        case '<':  return _nativeBool(lv < rv);
        case '<=': return _nativeBool(lv <= rv);
        case '>':  return _nativeBool(lv > rv);
        case '>=': return _nativeBool(lv >= rv);
        default:
            return _newError(`operador '${operator}' no soportado entre enteros`);
    }
}

function _evalFloatInfix(operator, lv, rv) {
    switch (operator) {
        case '+':  return new DFFloat(lv + rv);
        case '-':  return new DFFloat(lv - rv);
        case '*':  return new DFFloat(lv * rv);
        case '/':
            if (rv === 0) return _newError('division por cero');
            return new DFFloat(lv / rv);
        case '%':
            if (rv === 0) return _newError('modulo por cero');
            return new DFFloat(lv % rv);
        case '^':  return new DFFloat(Math.pow(lv, rv));
        case '==': return _nativeBool(lv === rv);
        case '!=': return _nativeBool(lv !== rv);
        case '<':  return _nativeBool(lv < rv);
        case '<=': return _nativeBool(lv <= rv);
        case '>':  return _nativeBool(lv > rv);
        case '>=': return _nativeBool(lv >= rv);
        default:
            return _newError(`operador '${operator}' no soportado entre flotantes`);
    }
}

function _evalStringInfix(operator, left, right) {
    if (operator === '+')  return new DFString(left.value + right.value);
    if (operator === '==') return _nativeBool(left.value === right.value);
    if (operator === '!=') return _nativeBool(left.value !== right.value);
    return _newError(`operador '${operator}' no soportado entre strings`);
}


// --------------------------------------------------------------------------
// Utilidades internas
// --------------------------------------------------------------------------

// Determina si un objeto es truthy en un contexto booleano.
// null, false, 0, 0.0, "" son falsy. Todo lo demas es truthy.
function _isTruthy(obj) {
    if (obj === NULL_OBJ) return false;
    if (obj === FALSE)    return false;
    if (obj === TRUE)     return true;
    if (obj instanceof DFInteger) return obj.value !== 0;
    if (obj instanceof DFFloat)   return obj.value !== 0.0;
    if (obj instanceof DFString)  return obj.value.length > 0;
    return true;
}

// Compara dos objetos por valor semantico.
function _objectsAreEqual(left, right) {
    if (left.type !== right.type) {
        if ((left instanceof DFInteger || left instanceof DFFloat) &&
            (right instanceof DFInteger || right instanceof DFFloat)) {
            return left.value === right.value;
        }
        return false;
    }
    if (left instanceof DFBoolean) return left === right; // singletons
    if (left instanceof DFInteger || left instanceof DFFloat) return left.value === right.value;
    if (left instanceof DFString)  return left.value === right.value;
    if (left instanceof DFNull)    return true;
    return left === right;
}

// Convierte un boolean de JS al singleton del lenguaje.
function _nativeBool(value) {
    return value ? TRUE : FALSE;
}

function _isError(obj) {
    return obj instanceof DFError;
}

function _newError(message) {
    return new DFError(message);
}


module.exports = { evaluate };
