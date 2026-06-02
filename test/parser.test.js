// parser.test.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Tests del analizador sintactico (Parser).
// Verifica que el parser construya el AST correcto para cada construccion
// del lenguaje. Cubre sentencias, expresiones, precedencia y errores.
// Ejecutar con: npm test

const { Lexer }  = require('../src/lexer');
const { Parser } = require('../src/parser');
const ast        = require('../src/ast');


// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

// Parsea codigo fuente y retorna el Program.
// Si hay errores de parseo, falla el test mostrando cuales son.
function parse(source) {
    const lexer   = new Lexer(source);
    const parser  = new Parser(lexer);
    const program = parser.parseProgram();

    if (parser.errors.length > 0) {
        const msgs = parser.errors.map(e => '  - ' + e).join('\n');
        throw new Error(`El parser reporto errores:\n${msgs}`);
    }

    return program;
}

// Parsea codigo que debe producir exactamente una sentencia y la retorna.
function parseSingle(source) {
    const program = parse(source);
    expect(program.statements).toHaveLength(1);
    return program.statements[0];
}

// Parsea codigo que es una expresion sola y retorna la Expression interna.
function parseExpr(source) {
    const stmt = parseSingle(source);
    expect(stmt).toBeInstanceOf(ast.ExpressionStatement);
    return stmt.expression;
}


// --------------------------------------------------------------------------
// Sentencia let
// --------------------------------------------------------------------------

describe('LetStatement', () => {

    test('let con entero: let x = 5;', () => {
        const stmt = parseSingle('let x = 5;');
        expect(stmt).toBeInstanceOf(ast.LetStatement);
        expect(stmt.tokenLiteral()).toBe('let');
        expect(stmt.name.value).toBe('x');
        expect(stmt.value).toBeInstanceOf(ast.IntegerLiteral);
        expect(stmt.value.value).toBe(5);
    });

    test('let con flotante: let pi = 3.14;', () => {
        const stmt = parseSingle('let pi = 3.14;');
        expect(stmt).toBeInstanceOf(ast.LetStatement);
        expect(stmt.name.value).toBe('pi');
        expect(stmt.value).toBeInstanceOf(ast.FloatLiteral);
        expect(stmt.value.value).toBe(3.14);
    });

    test('let con booleano true', () => {
        const stmt = parseSingle('let activo = true;');
        expect(stmt).toBeInstanceOf(ast.LetStatement);
        expect(stmt.value).toBeInstanceOf(ast.BooleanLiteral);
        expect(stmt.value.value).toBe(true);
    });

    test('let con booleano false', () => {
        const stmt = parseSingle('let inactivo = false;');
        expect(stmt.value.value).toBe(false);
    });

    test('let con string', () => {
        const stmt = parseSingle('let nombre = "Daniel";');
        expect(stmt.value).toBeInstanceOf(ast.StringLiteral);
        expect(stmt.value.value).toBe('Daniel');
    });

    test('let con expresion infija', () => {
        const stmt = parseSingle('let resultado = 10 + 5;');
        expect(stmt.value).toBeInstanceOf(ast.InfixExpression);
        expect(stmt.value.operator).toBe('+');
    });

    test('let con funcion asigna nombre automaticamente', () => {
        const stmt = parseSingle('let suma = function(a, b) { return a + b; };');
        expect(stmt.value).toBeInstanceOf(ast.FunctionLiteral);
        expect(stmt.value.name).toBe('suma');
    });

    test('let sin punto y coma (opcional)', () => {
        const stmt = parseSingle('let x = 5');
        expect(stmt).toBeInstanceOf(ast.LetStatement);
        expect(stmt.value.value).toBe(5);
    });

    test('multiples let', () => {
        const program = parse('let x = 5; let y = 10; let z = x;');
        expect(program.statements).toHaveLength(3);
        program.statements.forEach(s => expect(s).toBeInstanceOf(ast.LetStatement));
    });
});


// --------------------------------------------------------------------------
// Sentencia return
// --------------------------------------------------------------------------

describe('ReturnStatement', () => {

    test('return con entero', () => {
        const stmt = parseSingle('return 5;');
        expect(stmt).toBeInstanceOf(ast.ReturnStatement);
        expect(stmt.tokenLiteral()).toBe('return');
        expect(stmt.returnValue).toBeInstanceOf(ast.IntegerLiteral);
        expect(stmt.returnValue.value).toBe(5);
    });

    test('return con expresion', () => {
        const stmt = parseSingle('return x + 1;');
        expect(stmt.returnValue).toBeInstanceOf(ast.InfixExpression);
    });

    test('return con booleano', () => {
        const stmt = parseSingle('return true;');
        expect(stmt.returnValue).toBeInstanceOf(ast.BooleanLiteral);
        expect(stmt.returnValue.value).toBe(true);
    });
});


// --------------------------------------------------------------------------
// Sentencia print
// --------------------------------------------------------------------------

describe('PrintStatement', () => {

    test('print con entero', () => {
        const stmt = parseSingle('print(42);');
        expect(stmt).toBeInstanceOf(ast.PrintStatement);
        expect(stmt.tokenLiteral()).toBe('print');
        expect(stmt.value).toBeInstanceOf(ast.IntegerLiteral);
        expect(stmt.value.value).toBe(42);
    });

    test('print con string', () => {
        const stmt = parseSingle('print("hola mundo");');
        expect(stmt.value).toBeInstanceOf(ast.StringLiteral);
        expect(stmt.value.value).toBe('hola mundo');
    });

    test('print con expresion', () => {
        const stmt = parseSingle('print(x + 1);');
        expect(stmt.value).toBeInstanceOf(ast.InfixExpression);
    });

    test('print con variable', () => {
        const stmt = parseSingle('print(resultado);');
        expect(stmt.value).toBeInstanceOf(ast.Identifier);
        expect(stmt.value.value).toBe('resultado');
    });

    test('toString de print', () => {
        const stmt = parseSingle('print(42);');
        expect(stmt.toString()).toBe('print(42);');
    });
});


// --------------------------------------------------------------------------
// Literales
// --------------------------------------------------------------------------

describe('Literales', () => {

    test('entero: 42', () => {
        const expr = parseExpr('42');
        expect(expr).toBeInstanceOf(ast.IntegerLiteral);
        expect(expr.value).toBe(42);
        expect(expr.toString()).toBe('42');
    });

    test('flotante: 3.14', () => {
        const expr = parseExpr('3.14');
        expect(expr).toBeInstanceOf(ast.FloatLiteral);
        expect(expr.value).toBe(3.14);
    });

    test('string: "hola"', () => {
        const expr = parseExpr('"hola"');
        expect(expr).toBeInstanceOf(ast.StringLiteral);
        expect(expr.value).toBe('hola');
    });

    test('booleano true', () => {
        const expr = parseExpr('true');
        expect(expr).toBeInstanceOf(ast.BooleanLiteral);
        expect(expr.value).toBe(true);
        expect(expr.toString()).toBe('true');
    });

    test('booleano false', () => {
        const expr = parseExpr('false');
        expect(expr.value).toBe(false);
        expect(expr.toString()).toBe('false');
    });

    test('identificador', () => {
        const expr = parseExpr('miVariable');
        expect(expr).toBeInstanceOf(ast.Identifier);
        expect(expr.value).toBe('miVariable');
    });
});


// --------------------------------------------------------------------------
// Expresiones prefix
// --------------------------------------------------------------------------

describe('PrefixExpression', () => {

    test('negacion numerica: -5', () => {
        const expr = parseExpr('-5');
        expect(expr).toBeInstanceOf(ast.PrefixExpression);
        expect(expr.operator).toBe('-');
        expect(expr.right).toBeInstanceOf(ast.IntegerLiteral);
        expect(expr.right.value).toBe(5);
        expect(expr.toString()).toBe('(-5)');
    });

    test('negacion logica: !true', () => {
        const expr = parseExpr('!true');
        expect(expr).toBeInstanceOf(ast.PrefixExpression);
        expect(expr.operator).toBe('!');
        expect(expr.right).toBeInstanceOf(ast.BooleanLiteral);
    });

    test('negacion de identificador: -x', () => {
        const expr = parseExpr('-x');
        expect(expr.operator).toBe('-');
        expect(expr.right).toBeInstanceOf(ast.Identifier);
    });

    test('doble negacion: !!true', () => {
        const expr = parseExpr('!!true');
        expect(expr).toBeInstanceOf(ast.PrefixExpression);
        expect(expr.right).toBeInstanceOf(ast.PrefixExpression);
    });

    test('13 negaciones encadenadas', () => {
        const expr = parseExpr('!!!!!!!!!!!!!false');
        // debe ser un arbol de 13 PrefixExpression anidados
        let current = expr;
        let count = 0;
        while (current instanceof ast.PrefixExpression) {
            expect(current.operator).toBe('!');
            count++;
            current = current.right;
        }
        expect(count).toBe(13);
        expect(current).toBeInstanceOf(ast.BooleanLiteral);
        expect(current.value).toBe(false);
    });
});


// --------------------------------------------------------------------------
// Expresiones infix
// --------------------------------------------------------------------------

describe('InfixExpression - operadores aritmeticos', () => {

    test.each([
        ['5 + 3',  '+',  5, 3],
        ['10 - 4', '-',  10, 4],
        ['6 * 7',  '*',  6, 7],
        ['20 / 4', '/',  20, 4],
        ['10 % 3', '%',  10, 3],
        ['2 ^ 8',  '^',  2, 8],
    ])('%s', (source, operator, leftVal, rightVal) => {
        const expr = parseExpr(source);
        expect(expr).toBeInstanceOf(ast.InfixExpression);
        expect(expr.operator).toBe(operator);
        expect(expr.left.value).toBe(leftVal);
        expect(expr.right.value).toBe(rightVal);
    });
});

describe('InfixExpression - operadores de comparacion', () => {

    test.each([
        ['x == y', '=='],
        ['a != b', '!='],
        ['x < y',  '<'],
        ['x <= y', '<='],
        ['x > y',  '>'],
        ['x >= y', '>='],
    ])('%s', (source, operator) => {
        const expr = parseExpr(source);
        expect(expr).toBeInstanceOf(ast.InfixExpression);
        expect(expr.operator).toBe(operator);
    });
});

describe('InfixExpression - operadores logicos', () => {

    test('x and y', () => {
        const expr = parseExpr('x and y');
        expect(expr.operator).toBe('and');
    });

    test('a or b', () => {
        const expr = parseExpr('a or b');
        expect(expr.operator).toBe('or');
    });

    test('toString: (5 + 3)', () => {
        const expr = parseExpr('5 + 3');
        expect(expr.toString()).toBe('(5 + 3)');
    });
});


// --------------------------------------------------------------------------
// Precedencia de operadores
// --------------------------------------------------------------------------

describe('Precedencia de operadores', () => {

    test.each([
        ['2 + 3 * 4',          '(2 + (3 * 4))'],
        ['5 - 2 + 1',          '((5 - 2) + 1)'],
        ['(2 + 3) * 4',        '((2 + 3) * 4)'],
        ['-5 + 3',             '((-5) + 3)'],
        ['x < 5 and y > 3',   '((x < 5) and (y > 3))'],
        ['a or b and c',       '(a or (b and c))'],
        ['x + 1 < y * 2',     '((x + 1) < (y * 2))'],
        ['!true == false',     '((!true) == false)'],
        ['2 * 3 ^ 4',          '(2 * (3 ^ 4))'],
    ])('%s -> %s', (source, expected) => {
        const expr = parseExpr(source);
        expect(expr.toString()).toBe(expected);
    });
});


// --------------------------------------------------------------------------
// Expresiones agrupadas
// --------------------------------------------------------------------------

describe('Expresiones agrupadas', () => {

    test('(5 + 3)', () => {
        const expr = parseExpr('(5 + 3)');
        expect(expr).toBeInstanceOf(ast.InfixExpression);
        expect(expr.operator).toBe('+');
    });

    test('(1 + 2) * 3: la suma es el lado izquierdo', () => {
        const expr = parseExpr('(1 + 2) * 3');
        expect(expr.operator).toBe('*');
        expect(expr.left).toBeInstanceOf(ast.InfixExpression);
        expect(expr.left.operator).toBe('+');
    });

    test('((5)): doble agrupacion', () => {
        const expr = parseExpr('((5))');
        expect(expr).toBeInstanceOf(ast.IntegerLiteral);
        expect(expr.value).toBe(5);
    });
});


// --------------------------------------------------------------------------
// If / elseif / else
// --------------------------------------------------------------------------

describe('IfExpression', () => {

    test('if simple sin else', () => {
        const expr = parseExpr('if (x > 5) { return x; }');
        expect(expr).toBeInstanceOf(ast.IfExpression);
        expect(expr.condition).toBeInstanceOf(ast.InfixExpression);
        expect(expr.condition.operator).toBe('>');
        expect(expr.consequence.statements).toHaveLength(1);
        expect(expr.alternatives).toHaveLength(0);
        expect(expr.elseBlock).toBeNull();
    });

    test('if / else', () => {
        const expr = parseExpr('if (x) { 1 } else { 2 }');
        expect(expr.elseBlock).not.toBeNull();
        expect(expr.elseBlock.statements).toHaveLength(1);
    });

    test('if / elseif', () => {
        const expr = parseExpr('if (x > 0) { 1 } elseif (x == 0) { 0 }');
        expect(expr.alternatives).toHaveLength(1);
        expect(expr.alternatives[0].condition.operator).toBe('==');
        expect(expr.elseBlock).toBeNull();
    });

    test('if / elseif / else', () => {
        const expr = parseExpr('if (a) { 1 } elseif (b) { 2 } else { 3 }');
        expect(expr.alternatives).toHaveLength(1);
        expect(expr.elseBlock).not.toBeNull();
    });

    test('multiples elseif', () => {
        const expr = parseExpr(
            'if (a) { 1 } elseif (b) { 2 } elseif (c) { 3 } else { 4 }'
        );
        expect(expr.alternatives).toHaveLength(2);
        expect(expr.elseBlock).not.toBeNull();
    });

    test('condicional de la prueba final: verificar_numero', () => {
        const source = `
            if (n > 0) {
                return "Positivo";
            } elseif (n == 0) {
                return "Cero";
            } else {
                return "Negativo";
            }
        `;
        const expr = parseExpr(source);
        expect(expr).toBeInstanceOf(ast.IfExpression);
        expect(expr.alternatives).toHaveLength(1);
        expect(expr.elseBlock).not.toBeNull();
    });
});


// --------------------------------------------------------------------------
// Funciones
// --------------------------------------------------------------------------

describe('FunctionLiteral', () => {

    test('funcion sin parametros', () => {
        const expr = parseExpr('function() { return 5; }');
        expect(expr).toBeInstanceOf(ast.FunctionLiteral);
        expect(expr.parameters).toHaveLength(0);
        expect(expr.body.statements).toHaveLength(1);
    });

    test('funcion con un parametro', () => {
        const expr = parseExpr('function(x) { return x; }');
        expect(expr.parameters).toHaveLength(1);
        expect(expr.parameters[0].value).toBe('x');
    });

    test('funcion con multiples parametros', () => {
        const expr = parseExpr('function(x, y, z) { return x + y + z; }');
        expect(expr.parameters).toHaveLength(3);
        expect(expr.parameters.map(p => p.value)).toEqual(['x', 'y', 'z']);
    });

    test('funcion que retorna funcion (closure)', () => {
        const source = 'function(factor) { return function(x) { return x * factor; }; }';
        const expr = parseExpr(source);
        expect(expr).toBeInstanceOf(ast.FunctionLiteral);
        // el return contiene otra FunctionLiteral
        const returnStmt = expr.body.statements[0];
        expect(returnStmt).toBeInstanceOf(ast.ReturnStatement);
        expect(returnStmt.returnValue).toBeInstanceOf(ast.FunctionLiteral);
    });
});


// --------------------------------------------------------------------------
// Llamadas a funcion
// --------------------------------------------------------------------------

describe('CallExpression', () => {

    test('llamada sin argumentos', () => {
        const expr = parseExpr('miFuncion()');
        expect(expr).toBeInstanceOf(ast.CallExpression);
        expect(expr.func.value).toBe('miFuncion');
        expect(expr.arguments).toHaveLength(0);
    });

    test('llamada con un argumento', () => {
        const expr = parseExpr('factorial(5)');
        expect(expr.arguments).toHaveLength(1);
        expect(expr.arguments[0].value).toBe(5);
    });

    test('llamada con multiples argumentos', () => {
        const expr = parseExpr('suma(1, 2, 3)');
        expect(expr.arguments).toHaveLength(3);
    });

    test('llamada con expresiones como argumentos', () => {
        const expr = parseExpr('f(x + 1, y * 2)');
        expect(expr.arguments[0]).toBeInstanceOf(ast.InfixExpression);
        expect(expr.arguments[1]).toBeInstanceOf(ast.InfixExpression);
    });

    test('llamada anidada', () => {
        const expr = parseExpr('suma(fact(3), fact(4))');
        expect(expr.arguments[0]).toBeInstanceOf(ast.CallExpression);
        expect(expr.arguments[1]).toBeInstanceOf(ast.CallExpression);
    });

    test('toString: suma(1, 2)', () => {
        const expr = parseExpr('suma(1, 2)');
        expect(expr.toString()).toBe('suma(1, 2)');
    });
});


// --------------------------------------------------------------------------
// While
// --------------------------------------------------------------------------

describe('WhileStatement', () => {

    test('while basico', () => {
        const stmt = parseSingle('while (x < 10) { let x = x + 1; }');
        expect(stmt).toBeInstanceOf(ast.WhileStatement);
        expect(stmt.tokenLiteral()).toBe('while');
        expect(stmt.condition).toBeInstanceOf(ast.InfixExpression);
        expect(stmt.condition.operator).toBe('<');
        expect(stmt.body.statements).toHaveLength(1);
    });

    test('while con condicion booleana: while (true)', () => {
        const stmt = parseSingle('while (true) { break; }');
        expect(stmt.condition).toBeInstanceOf(ast.BooleanLiteral);
        expect(stmt.condition.value).toBe(true);
    });

    test('while con multiples sentencias en el cuerpo', () => {
        const source = `
            while (i < 5) {
                print(i);
                let i = i + 1;
            }
        `;
        const stmt = parseSingle(source);
        expect(stmt.body.statements).toHaveLength(2);
    });

    test('while con continue y break de la prueba final', () => {
        const source = `
            while (i < 10) {
                let i = i + 1;
                if (i % 2 != 0) { continue; }
                if (i > 8) { break; }
                let pares = pares + i;
            }
        `;
        const stmt = parseSingle(source);
        expect(stmt).toBeInstanceOf(ast.WhileStatement);
        expect(stmt.body.statements).toHaveLength(4);
    });
});


// --------------------------------------------------------------------------
// For
// --------------------------------------------------------------------------

describe('ForStatement', () => {

    test('for completo', () => {
        const stmt = parseSingle(
            'for (let i = 0; i < 10; let i = i + 1) { print(i); }'
        );
        expect(stmt).toBeInstanceOf(ast.ForStatement);
        expect(stmt.tokenLiteral()).toBe('for');
        expect(stmt.init).toBeInstanceOf(ast.LetStatement);
        expect(stmt.init.name.value).toBe('i');
        expect(stmt.condition).toBeInstanceOf(ast.InfixExpression);
        expect(stmt.condition.operator).toBe('<');
        expect(stmt.update).toBeInstanceOf(ast.LetStatement);
        expect(stmt.body.statements).toHaveLength(1);
    });

    test('for de la prueba final: suma 1 a 5', () => {
        const source = `
            for (let j = 1; j <= 5; let j = j + 1) {
                let sum_for = sum_for + j;
            }
        `;
        const stmt = parseSingle(source);
        expect(stmt.condition.operator).toBe('<=');
        expect(stmt.init.name.value).toBe('j');
    });
});


// --------------------------------------------------------------------------
// Break y continue
// --------------------------------------------------------------------------

describe('BreakStatement y ContinueStatement', () => {

    test('break;', () => {
        const stmt = parseSingle('break;');
        expect(stmt).toBeInstanceOf(ast.BreakStatement);
        expect(stmt.tokenLiteral()).toBe('break');
        expect(stmt.toString()).toBe('break;');
    });

    test('continue;', () => {
        const stmt = parseSingle('continue;');
        expect(stmt).toBeInstanceOf(ast.ContinueStatement);
        expect(stmt.tokenLiteral()).toBe('continue');
        expect(stmt.toString()).toBe('continue;');
    });

    test('break dentro de while', () => {
        const stmt = parseSingle('while (true) { break; }');
        expect(stmt.body.statements[0]).toBeInstanceOf(ast.BreakStatement);
    });

    test('continue dentro de while', () => {
        const stmt = parseSingle('while (true) { continue; }');
        expect(stmt.body.statements[0]).toBeInstanceOf(ast.ContinueStatement);
    });
});


// --------------------------------------------------------------------------
// Representacion string del AST (toString)
// --------------------------------------------------------------------------

describe('toString de nodos del AST', () => {

    test('let x = 5;', () => {
        const stmt = parseSingle('let x = 5;');
        expect(stmt.toString()).toBe('let x = 5;');
    });

    test('return 5;', () => {
        const stmt = parseSingle('return 5;');
        expect(stmt.toString()).toBe('return 5;');
    });

    test('expresion infija: (5 + 3)', () => {
        const expr = parseExpr('5 + 3');
        expect(expr.toString()).toBe('(5 + 3)');
    });

    test('expresion prefix: (-5)', () => {
        const expr = parseExpr('-5');
        expect(expr.toString()).toBe('(-5)');
    });

    test('string literal con comillas', () => {
        const expr = parseExpr('"hola"');
        expect(expr.toString()).toBe('"hola"');
    });

    test('booleanos en minuscula', () => {
        expect(parseExpr('true').toString()).toBe('true');
        expect(parseExpr('false').toString()).toBe('false');
    });
});


// --------------------------------------------------------------------------
// Manejo de errores del parser
// --------------------------------------------------------------------------

describe('Errores del parser', () => {

    test('let sin identificador reporta error', () => {
        const lexer  = new Lexer('let = 5;');
        const parser = new Parser(lexer);
        parser.parseProgram();
        expect(parser.errors.length).toBeGreaterThan(0);
        expect(parser.errors[0]).toContain('IDENTIFIER');
    });

    test('let sin asignacion reporta error', () => {
        const lexer  = new Lexer('let x 5;');
        const parser = new Parser(lexer);
        parser.parseProgram();
        expect(parser.errors.length).toBeGreaterThan(0);
        expect(parser.errors[0]).toContain('ASSIGN');
    });

    test('parentesis sin cerrar reporta error', () => {
        const lexer  = new Lexer('(5 + 3');
        const parser = new Parser(lexer);
        parser.parseProgram();
        expect(parser.errors.length).toBeGreaterThan(0);
    });
});


// --------------------------------------------------------------------------
// Programas completos
// --------------------------------------------------------------------------

describe('Programas completos', () => {

    test('funcion factorial recursiva', () => {
        const source = `
            let fact = function(n) {
                if (n <= 1) { return 1; }
                return n * fact(n - 1);
            };
            let resultado = fact(5);
            print(resultado);
        `;
        const program = parse(source);
        expect(program.statements).toHaveLength(3);
        expect(program.statements[0]).toBeInstanceOf(ast.LetStatement);
        expect(program.statements[1]).toBeInstanceOf(ast.LetStatement);
        expect(program.statements[2]).toBeInstanceOf(ast.PrintStatement);
    });

    test('closure crear_multiplicador', () => {
        const source = `
            let crear_multiplicador = function(factor) {
                return function(x) { return x * factor; };
            };
            let triple = crear_multiplicador(3);
        `;
        const program = parse(source);
        expect(program.statements).toHaveLength(2);
        // la funcion externa tiene nombre asignado
        const fn = program.statements[0].value;
        expect(fn).toBeInstanceOf(ast.FunctionLiteral);
        expect(fn.name).toBe('crear_multiplicador');
    });

    test('programa con while, continue y break', () => {
        const source = `
            let x = 0;
            while (x < 5) {
                let x = x + 1;
                if (x == 3) { continue; }
                if (x == 5) { break; }
            }
        `;
        const program = parse(source);
        expect(program.statements).toHaveLength(2);
        expect(program.statements[1]).toBeInstanceOf(ast.WhileStatement);
    });

    test('programa con for', () => {
        const source = `
            for (let j = 1; j <= 5; let j = j + 1) {
                let sum_for = sum_for + j;
            }
        `;
        const program = parse(source);
        expect(program.statements).toHaveLength(1);
        expect(program.statements[0]).toBeInstanceOf(ast.ForStatement);
    });

    test('programa vacio', () => {
        const program = parse('');
        expect(program.statements).toHaveLength(0);
    });

    test('programa con solo comentarios', () => {
        const program = parse('// comentario\n// otro');
        expect(program.statements).toHaveLength(0);
    });

    test('prueba final completa parsea sin errores', () => {
        const source = `
            let a = 10.5;
            let b = 2;
            print(a * b);
            print(a / b);
            print(2 ^ 3 + 1);
            print(17 % 5);
            let saludo = "Hola";
            let mundo = "Mundo";
            print(saludo + " " + mundo + "!!!");
            print("Laura" == "Laura");
            let verificar_numero = function(n) {
                if (n > 0) { return "Positivo"; }
                elseif (n == 0) { return "Cero"; }
                else { return "Negativo"; }
            };
            let i = 0;
            let pares = 0;
            while (i < 10) {
                let i = i + 1;
                if (i % 2 != 0) { continue; }
                if (i > 8) { break; }
                let pares = pares + i;
            }
            for (let j = 1; j <= 5; let j = j + 1) {
                let sum_for = sum_for + j;
            }
            let crear_multiplicador = function(factor) {
                return function(x) { return x * factor; };
            };
            let triple = crear_multiplicador(3);
            print(triple(7));
            let fact = function(n) {
                if (n <= 1) { return 1; }
                return n * fact(n - 1);
            };
            print(fact(5));
            let muchos_bangs = !!!!!!!!!!!!!false;
            print(muchos_bangs);
        `;
        const lexer  = new Lexer(source);
        const parser = new Parser(lexer);
        parser.parseProgram();
        expect(parser.errors).toHaveLength(0);
    });
});
