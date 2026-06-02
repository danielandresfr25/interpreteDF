// ast.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Define todos los nodos del Arbol Sintactico Abstracto (AST).
// El Parser construye este arbol a partir de los tokens del Lexer.
// El Evaluador lo recorre para ejecutar el programa.
//
// Jerarquia:
//   Node
//   |- Statement  (sentencias: no producen valor por si solas)
//   |   |- Program, LetStatement, ReturnStatement, ExpressionStatement
//   |   |- BlockStatement, WhileStatement, ForStatement
//   |   |- BreakStatement, ContinueStatement, PrintStatement
//   |
//   |- Expression (expresiones: producen un valor)
//       |- Identifier, IntegerLiteral, FloatLiteral, StringLiteral, BooleanLiteral
//       |- PrefixExpression, InfixExpression
//       |- IfExpression, FunctionLiteral, CallExpression


// --------------------------------------------------------------------------
// Nodo raiz
// --------------------------------------------------------------------------

// Contiene todas las sentencias del programa. Es el punto de entrada
// que el evaluador recibe.
class Program {
    constructor() {
        this.statements = [];
    }

    tokenLiteral() {
        if (this.statements.length > 0) return this.statements[0].tokenLiteral();
        return '';
    }

    toString() {
        return this.statements.map(s => s.toString()).join('\n');
    }
}


// --------------------------------------------------------------------------
// Sentencias (Statements)
// --------------------------------------------------------------------------

// let <nombre> = <expresion>;
class LetStatement {
    constructor(token, name, value) {
        this.token = token;  // token LET
        this.name  = name;   // Identifier
        this.value = value;  // Expression
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        return `let ${this.name} = ${this.value};`;
    }
}

// return <expresion>;
class ReturnStatement {
    constructor(token, returnValue) {
        this.token       = token;        // token RETURN
        this.returnValue = returnValue;  // Expression
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        return `return ${this.returnValue};`;
    }
}

// Una expresion usada como sentencia completa: miFuncion(x);
class ExpressionStatement {
    constructor(token, expression = null) {
        this.token      = token;       // primer token de la expresion
        this.expression = expression;
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        return this.expression ? this.expression.toString() : '';
    }
}

// Bloque de sentencias delimitado por llaves: { stmt; stmt; }
// Se usa en if, while, for y funciones.
class BlockStatement {
    constructor(token) {
        this.token      = token;  // token '{'
        this.statements = [];
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        const stmts = this.statements.map(s => '  ' + s.toString()).join('\n');
        return `{\n${stmts}\n}`;
    }
}

// while (<condicion>) { <cuerpo> }
class WhileStatement {
    constructor(token, condition, body) {
        this.token     = token;      // token WHILE
        this.condition = condition;  // Expression
        this.body      = body;       // BlockStatement
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        return `while (${this.condition}) ${this.body}`;
    }
}

// for (<init>; <condicion>; <update>) { <cuerpo> }
class ForStatement {
    constructor(token, init, condition, update, body) {
        this.token     = token;      // token FOR
        this.init      = init;       // Statement (puede ser null)
        this.condition = condition;  // Expression (puede ser null)
        this.update    = update;     // Statement (puede ser null)
        this.body      = body;       // BlockStatement
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        return `for (${this.init}; ${this.condition}; ${this.update}) ${this.body}`;
    }
}

// break; - interrumpe el bucle mas cercano
class BreakStatement {
    constructor(token) {
        this.token = token;  // token BREAK
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return 'break;'; }
}

// continue; - salta al siguiente ciclo del bucle
class ContinueStatement {
    constructor(token) {
        this.token = token;  // token CONTINUE
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return 'continue;'; }
}

// print(<expresion>);
class PrintStatement {
    constructor(token, value) {
        this.token = token;  // token PRINT
        this.value = value;  // Expression
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        return `print(${this.value});`;
    }
}


// --------------------------------------------------------------------------
// Expresiones (Expressions)
// --------------------------------------------------------------------------

// Nombre de variable o funcion: x, resultado, miFuncion
class Identifier {
    constructor(token, value) {
        this.token = token;  // token IDENTIFIER
        this.value = value;  // string con el nombre
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return this.value; }
}

// Numero entero: 42, 0, 100
class IntegerLiteral {
    constructor(token, value) {
        this.token = token;  // token INTEGER
        this.value = value;  // number (int)
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return String(this.value); }
}

// Numero decimal: 3.14, 10.5
class FloatLiteral {
    constructor(token, value) {
        this.token = token;  // token FLOAT
        this.value = value;  // number (float)
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return String(this.value); }
}

// Cadena de texto: "hola mundo"
class StringLiteral {
    constructor(token, value) {
        this.token = token;  // token STRING
        this.value = value;  // string sin comillas
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return `"${this.value}"`; }
}

// Literales booleanos: true o false
class BooleanLiteral {
    constructor(token, value) {
        this.token = token;  // token TRUE o FALSE
        this.value = value;  // boolean de JS
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return this.value ? 'true' : 'false'; }
}

// Expresion con operador prefijo: !expr o -expr
class PrefixExpression {
    constructor(token, operator, right = null) {
        this.token    = token;     // token del operador (! o -)
        this.operator = operator;  // string del operador
        this.right    = right;     // Expression
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return `(${this.operator}${this.right})`; }
}

// Expresion con operador infijo: left OP right
// Cubre aritmetica, comparacion y logica.
class InfixExpression {
    constructor(token, left, operator, right = null) {
        this.token    = token;     // token del operador
        this.left     = left;      // Expression
        this.operator = operator;  // string del operador
        this.right    = right;     // Expression
    }

    tokenLiteral() { return this.token.literal; }
    toString() { return `(${this.left} ${this.operator} ${this.right})`; }
}

// if (cond) { } elseif (c) { } else { }
// alternatives es un array de { condition, block } para los elseif.
class IfExpression {
    constructor(token, condition, consequence, alternatives = [], elseBlock = null) {
        this.token        = token;         // token IF
        this.condition    = condition;     // Expression
        this.consequence  = consequence;   // BlockStatement
        this.alternatives = alternatives;  // [{ condition, block }]
        this.elseBlock    = elseBlock;     // BlockStatement o null
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        let result = `if (${this.condition}) ${this.consequence}`;
        for (const alt of this.alternatives) {
            result += ` elseif (${alt.condition}) ${alt.block}`;
        }
        if (this.elseBlock) result += ` else ${this.elseBlock}`;
        return result;
    }
}

// Definicion de funcion: function(params) { body }
// Las funciones son valores de primera clase en DaniFernandez.
class FunctionLiteral {
    constructor(token, parameters, body, name = '') {
        this.token      = token;       // token FUNCTION
        this.parameters = parameters;  // [Identifier]
        this.body       = body;        // BlockStatement
        this.name       = name;        // nombre si fue asignada con let
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        const params  = this.parameters.map(p => p.toString()).join(', ');
        const nameStr = this.name ? ` ${this.name}` : '';
        return `function${nameStr}(${params}) ${this.body}`;
    }
}

// Llamada a funcion: funcion(arg1, arg2)
class CallExpression {
    constructor(token, func, args) {
        this.token     = token;   // token '('
        this.func      = func;    // Expression (Identifier o FunctionLiteral)
        this.arguments = args;    // [Expression]
    }

    tokenLiteral() { return this.token.literal; }
    toString() {
        const args = this.arguments.map(a => a.toString()).join(', ');
        return `${this.func}(${args})`;
    }
}


module.exports = {
    Program,
    LetStatement, ReturnStatement, ExpressionStatement,
    BlockStatement, WhileStatement, ForStatement,
    BreakStatement, ContinueStatement, PrintStatement,
    Identifier,
    IntegerLiteral, FloatLiteral, StringLiteral, BooleanLiteral,
    PrefixExpression, InfixExpression,
    IfExpression, FunctionLiteral, CallExpression,
};
