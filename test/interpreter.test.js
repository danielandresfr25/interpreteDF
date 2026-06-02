// interpreter.test.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Tests del interprete completo: lexer + parser + evaluador.
// Cubre todas las operaciones de la prueba final.
// Ejecutar con: npm test

const { Lexer }       = require('../src/lexer');
const { Parser }      = require('../src/parser');
const { evaluate }    = require('../src/evaluator');
const { Environment } = require('../src/environment');
const {
    DFInteger, DFFloat, DFBoolean, DFString, DFNull, DFError,
    ObjectType, NULL_OBJ,
} = require('../src/object_system');


// --------------------------------------------------------------------------
// Helper
// --------------------------------------------------------------------------

function run(source) {
    const lexer   = new Lexer(source);
    const parser  = new Parser(lexer);
    const program = parser.parseProgram();
    const env     = new Environment();
    return evaluate(program, env);
}

function runWithEnv(source, env) {
    const lexer   = new Lexer(source);
    const parser  = new Parser(lexer);
    const program = parser.parseProgram();
    return evaluate(program, env);
}

function assertInteger(result, expected) {
    expect(result).toBeInstanceOf(DFInteger);
    expect(result.value).toBe(expected);
}

function assertFloat(result, expected) {
    expect(result).toBeInstanceOf(DFFloat);
    expect(Math.abs(result.value - expected)).toBeLessThan(1e-9);
}

function assertBool(result, expected) {
    expect(result).toBeInstanceOf(DFBoolean);
    expect(result.value).toBe(expected);
}

function assertString(result, expected) {
    expect(result).toBeInstanceOf(DFString);
    expect(result.value).toBe(expected);
}

function assertError(result, fragment = '') {
    expect(result).toBeInstanceOf(DFError);
    if (fragment) expect(result.message).toContain(fragment);
}


// --------------------------------------------------------------------------
// 1. Aritmetica y flotantes
// --------------------------------------------------------------------------

describe('Aritmetica y flotantes', () => {

    test('suma de enteros', () => {
        assertInteger(run('3 + 4;'), 7);
    });

    test('resta de enteros', () => {
        assertInteger(run('10 - 3;'), 7);
    });

    test('multiplicacion de enteros', () => {
        assertInteger(run('4 * 5;'), 20);
    });

    test('division exacta retorna entero', () => {
        assertInteger(run('10 / 2;'), 5);
    });

    test('division no exacta retorna flotante', () => {
        assertFloat(run('7 / 2;'), 3.5);
    });

    test('modulo: 17 % 5 = 2', () => {
        assertInteger(run('17 % 5;'), 2);
    });

    test('potencia: 2 ^ 3 = 8', () => {
        assertInteger(run('2 ^ 3;'), 8);
    });

    test('potencia + suma: 2 ^ 3 + 1 = 9', () => {
        assertInteger(run('2 ^ 3 + 1;'), 9);
    });

    test('flotante: 10.5 * 2 = 21', () => {
        assertFloat(run('10.5 * 2;'), 21.0);
    });

    test('flotante: 10.5 / 2 = 5.25', () => {
        assertFloat(run('10.5 / 2;'), 5.25);
    });

    test('aritmetica mixta int y float', () => {
        assertFloat(run('3 + 1.5;'), 4.5);
    });

    test('division por cero retorna error', () => {
        assertError(run('5 / 0;'), 'cero');
    });

    test('modulo por cero retorna error', () => {
        assertError(run('5 % 0;'), 'cero');
    });
});


// --------------------------------------------------------------------------
// 2. Cadenas de texto
// --------------------------------------------------------------------------

describe('Cadenas de texto', () => {

    test('string simple', () => {
        assertString(run('"hola mundo";'), 'hola mundo');
    });

    test('concatenacion con +', () => {
        assertString(run('"Hola" + " " + "Mundo" + "!!!";'), 'Hola Mundo!!!');
    });

    test('igualdad de strings true', () => {
        assertBool(run('"Laura" == "Laura";'), true);
    });

    test('igualdad de strings false', () => {
        assertBool(run('"abc" == "xyz";'), false);
    });

    test('desigualdad de strings', () => {
        assertBool(run('"abc" != "xyz";'), true);
    });

    test('string vacio es falsy', () => {
        assertBool(run('!"";'), true);
    });
});


// --------------------------------------------------------------------------
// 3. Condicionales
// --------------------------------------------------------------------------

describe('Condicionales if / elseif / else', () => {

    test('if verdadero', () => {
        assertInteger(run('if (true) { 10; }'), 10);
    });

    test('if falso sin else retorna null', () => {
        expect(run('if (false) { 10; }')).toBeInstanceOf(DFNull);
    });

    test('if / else - rama verdadera', () => {
        assertInteger(run('if (true) { 10; } else { 20; }'), 10);
    });

    test('if / else - rama falsa', () => {
        assertInteger(run('if (false) { 10; } else { 20; }'), 20);
    });

    test('verificar_numero(5) = Positivo', () => {
        const src = `
            let verificar_numero = function(n) {
                if (n > 0) { return "Positivo"; }
                elseif (n == 0) { return "Cero"; }
                else { return "Negativo"; }
            };
            verificar_numero(5);
        `;
        assertString(run(src), 'Positivo');
    });

    test('verificar_numero(-3) = Negativo', () => {
        const src = `
            let verificar_numero = function(n) {
                if (n > 0) { return "Positivo"; }
                elseif (n == 0) { return "Cero"; }
                else { return "Negativo"; }
            };
            verificar_numero(-3);
        `;
        assertString(run(src), 'Negativo');
    });

    test('verificar_numero(0) = Cero', () => {
        const src = `
            let verificar_numero = function(n) {
                if (n > 0) { return "Positivo"; }
                elseif (n == 0) { return "Cero"; }
                else { return "Negativo"; }
            };
            verificar_numero(0);
        `;
        assertString(run(src), 'Cero');
    });
});


// --------------------------------------------------------------------------
// 4. Bucle while con continue y break
// --------------------------------------------------------------------------

describe('Bucle while con continue y break', () => {

    test('while basico acumula valor', () => {
        const src = `
            let x = 0;
            while (x < 5) { let x = x + 1; }
            x;
        `;
        assertInteger(run(src), 5);
    });

    test('while con break sale en el momento correcto', () => {
        const src = `
            let x = 0;
            while (true) {
                let x = x + 1;
                if (x == 3) { break; }
            }
            x;
        `;
        assertInteger(run(src), 3);
    });

    test('while con continue: suma pares <= 8 = 20', () => {
        const src = `
            let i = 0;
            let pares = 0;
            while (i < 10) {
                let i = i + 1;
                if (i % 2 != 0) { continue; }
                if (i > 8) { break; }
                let pares = pares + i;
            }
            pares;
        `;
        assertInteger(run(src), 20);
    });
});


// --------------------------------------------------------------------------
// 5. Bucle for
// --------------------------------------------------------------------------

describe('Bucle for', () => {

    test('for: suma 1 a 5 = 15', () => {
        const src = `
            let sum_for = 0;
            for (let j = 1; j <= 5; let j = j + 1) {
                let sum_for = sum_for + j;
            }
            sum_for;
        `;
        assertInteger(run(src), 15);
    });

    test('for con break', () => {
        const src = `
            let suma = 0;
            for (let i = 0; i < 10; let i = i + 1) {
                if (i == 3) { break; }
                let suma = suma + i;
            }
            suma;
        `;
        assertInteger(run(src), 3);
    });

    test('for con continue', () => {
        const src = `
            let suma = 0;
            for (let i = 1; i <= 5; let i = i + 1) {
                if (i == 3) { continue; }
                let suma = suma + i;
            }
            suma;
        `;
        assertInteger(run(src), 12);
    });
});


// --------------------------------------------------------------------------
// 6. Funciones y closures
// --------------------------------------------------------------------------

describe('Funciones y closures', () => {

    test('funcion de identidad', () => {
        assertInteger(run('let id = function(x) { x; }; id(5);'), 5);
    });

    test('funcion con return', () => {
        assertInteger(run('let doble = function(x) { return x * 2; }; doble(7);'), 14);
    });

    test('closure: crear_multiplicador', () => {
        const src = `
            let crear_multiplicador = function(factor) {
                return function(x) { return x * factor; };
            };
            let triple = crear_multiplicador(3);
            triple(7);
        `;
        assertInteger(run(src), 21);
    });

    test('closure: make_adder', () => {
        const src = `
            let make_adder = function(n) {
                function(x) { x + n; }
            };
            let add5 = make_adder(5);
            add5(10);
        `;
        assertInteger(run(src), 15);
    });

    test('error: numero incorrecto de argumentos', () => {
        assertError(
            run('let f = function(a, b) { a + b; }; f(1);'),
            'argumentos'
        );
    });
});


// --------------------------------------------------------------------------
// 7. Funciones recursivas
// --------------------------------------------------------------------------

describe('Funciones recursivas', () => {

    test('factorial(5) = 120', () => {
        const src = `
            let fact = function(n) {
                if (n <= 1) { return 1; }
                return n * fact(n - 1);
            };
            fact(5);
        `;
        assertInteger(run(src), 120);
    });

    test('factorial(10) = 3628800', () => {
        const src = `
            let fact = function(n) {
                if (n <= 1) { return 1; }
                return n * fact(n - 1);
            };
            fact(10);
        `;
        assertInteger(run(src), 3628800);
    });
});


// --------------------------------------------------------------------------
// 8. Evaluacion logica extrema
// --------------------------------------------------------------------------

describe('Evaluacion logica extrema', () => {

    test('!false = true', () => {
        assertBool(run('!false;'), true);
    });

    test('!!false = false', () => {
        assertBool(run('!!false;'), false);
    });

    test('13 negaciones sobre false = true (impar)', () => {
        assertBool(run('!!!!!!!!!!!!!false;'), true);
    });

    test('and y or basicos', () => {
        assertBool(run('true and true;'), true);
        assertBool(run('true and false;'), false);
        assertBool(run('false or true;'), true);
        assertBool(run('false or false;'), false);
    });

    test('logica con expresiones: 3 > 2 and 5 != 6', () => {
        assertBool(run('3 > 2 and 5 != 6;'), true);
    });
});


// --------------------------------------------------------------------------
// 9. Variables y scope
// --------------------------------------------------------------------------

describe('Variables y scope', () => {

    test('let asigna valor', () => {
        assertInteger(run('let x = 5; x;'), 5);
    });

    test('let redefine en el mismo scope', () => {
        assertInteger(run('let x = 5; let x = 10; x;'), 10);
    });

    test('variable no definida retorna error', () => {
        assertError(run('fooBarBaz;'), 'no definida');
    });

    test('scope de funcion no afecta al externo', () => {
        const src = `
            let x = 10;
            let f = function() { let x = 99; x; };
            f();
            x;
        `;
        assertInteger(run(src), 10);
    });
});


// --------------------------------------------------------------------------
// 10. Prueba final completa (excepto fib)
// --------------------------------------------------------------------------

describe('Prueba final completa', () => {

    test('toda la prueba final corre sin errores de ejecucion', () => {
        const src = `
            let a = 10.5;
            let b = 2;
            let r1 = a * b;
            let r2 = a / b;
            let r3 = 2 ^ 3 + 1;
            let r4 = 17 % 5;
            let saludo = "Hola";
            let mundo = "Mundo";
            let concat = saludo + " " + mundo + "!!!";
            let strEq = "Laura" == "Laura";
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
            let sum_for = 0;
            for (let j = 1; j <= 5; let j = j + 1) {
                let sum_for = sum_for + j;
            }
            let crear_multiplicador = function(factor) {
                return function(x) { return x * factor; };
            };
            let triple = crear_multiplicador(3);
            let fact = function(n) {
                if (n <= 1) { return 1; }
                return n * fact(n - 1);
            };
            let muchos_bangs = !!!!!!!!!!!!!false;
            muchos_bangs;
        `;

        const result = run(src);
        expect(result).not.toBeInstanceOf(DFError);
        assertBool(result, true);
    });

    test('aritmetica: 10.5 * 2 = 21', () => {
        assertFloat(run('10.5 * 2;'), 21.0);
    });

    test('aritmetica: 10.5 / 2 = 5.25', () => {
        assertFloat(run('10.5 / 2;'), 5.25);
    });

    test('aritmetica: 2 ^ 3 + 1 = 9', () => {
        assertInteger(run('2 ^ 3 + 1;'), 9);
    });

    test('while con pares: suma = 20', () => {
        const src = `
            let i = 0;
            let pares = 0;
            while (i < 10) {
                let i = i + 1;
                if (i % 2 != 0) { continue; }
                if (i > 8) { break; }
                let pares = pares + i;
            }
            pares;
        `;
        assertInteger(run(src), 20);
    });

    test('for: suma 1 a 5 = 15', () => {
        const src = `
            let sum_for = 0;
            for (let j = 1; j <= 5; let j = j + 1) {
                let sum_for = sum_for + j;
            }
            sum_for;
        `;
        assertInteger(run(src), 15);
    });

    test('closure triple(7) = 21', () => {
        const src = `
            let crear_multiplicador = function(factor) {
                return function(x) { return x * factor; };
            };
            let triple = crear_multiplicador(3);
            triple(7);
        `;
        assertInteger(run(src), 21);
    });

    test('factorial(5) = 120', () => {
        const src = `
            let fact = function(n) {
                if (n <= 1) { return 1; }
                return n * fact(n - 1);
            };
            fact(5);
        `;
        assertInteger(run(src), 120);
    });

    test('13 negaciones sobre false = true', () => {
        assertBool(run('!!!!!!!!!!!!!false;'), true);
    });
});
