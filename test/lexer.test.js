// lexer.test.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Suite de tests del lexer. Cubre todos los tipos de tokens, casos borde
// y el comportamiento esperado frente al codigo de la prueba final.
// Ejecutar con: npm test

const { Lexer }     = require('../src/lexer');
const { TokenType } = require('../src/tokens');


// Tokeniza un string y retorna la lista de tokens sin el EOF final.
function tokenize(source) {
    const lexer  = new Lexer(source);
    const tokens = [];
    while (true) {
        const tok = lexer.nextToken();
        if (tok.tokenType === TokenType.EOF) break;
        tokens.push(tok);
    }
    return tokens;
}


// --------------------------------------------------------------------------
// Operadores aritmeticos
// --------------------------------------------------------------------------

describe('Operadores aritmeticos', () => {

    test('suma: +', () => {
        const tokens = tokenize('+');
        expect(tokens).toHaveLength(1);
        expect(tokens[0].tokenType).toBe(TokenType.PLUS);
        expect(tokens[0].literal).toBe('+');
    });

    test('resta: -', () => {
        expect(tokenize('-')[0].tokenType).toBe(TokenType.MINUS);
    });

    test('multiplicacion: *', () => {
        expect(tokenize('*')[0].tokenType).toBe(TokenType.MULTIPLY);
    });

    test('division: /', () => {
        expect(tokenize('/')[0].tokenType).toBe(TokenType.DIVISION);
    });

    test('modulo: %', () => {
        expect(tokenize('%')[0].tokenType).toBe(TokenType.MOD);
    });

    test('potencia: ^', () => {
        expect(tokenize('^')[0].tokenType).toBe(TokenType.POW);
    });

    test('expresion aritmetica: 10 + 3 * 2 - 1', () => {
        const tipos = tokenize('10 + 3 * 2 - 1').map(t => t.tokenType);
        expect(tipos).toEqual([
            TokenType.INTEGER,
            TokenType.PLUS,
            TokenType.INTEGER,
            TokenType.MULTIPLY,
            TokenType.INTEGER,
            TokenType.MINUS,
            TokenType.INTEGER,
        ]);
    });
});


// --------------------------------------------------------------------------
// Operadores de comparacion
// --------------------------------------------------------------------------

describe('Operadores de comparacion', () => {

    test('igual: ==', () => {
        const tokens = tokenize('==');
        expect(tokens).toHaveLength(1);
        expect(tokens[0].tokenType).toBe(TokenType.EQ);
        expect(tokens[0].literal).toBe('==');
    });

    test('diferente: !=', () => {
        const tokens = tokenize('!=');
        expect(tokens[0].tokenType).toBe(TokenType.DIF);
        expect(tokens[0].literal).toBe('!=');
    });

    test('menor que: <', () => {
        expect(tokenize('<')[0].tokenType).toBe(TokenType.LT);
    });

    test('menor o igual: <=', () => {
        const tokens = tokenize('<=');
        expect(tokens[0].tokenType).toBe(TokenType.LTE);
        expect(tokens[0].literal).toBe('<=');
    });

    test('mayor que: >', () => {
        expect(tokenize('>')[0].tokenType).toBe(TokenType.GT);
    });

    test('mayor o igual: >=', () => {
        const tokens = tokenize('>=');
        expect(tokens[0].tokenType).toBe(TokenType.GTE);
        expect(tokens[0].literal).toBe('>=');
    });

    test('asignacion simple: =', () => {
        expect(tokenize('=')[0].tokenType).toBe(TokenType.ASSIGN);
    });

    test('= no se confunde con ==', () => {
        const tokens = tokenize('= ==');
        expect(tokens[0].tokenType).toBe(TokenType.ASSIGN);
        expect(tokens[1].tokenType).toBe(TokenType.EQ);
    });
});


// --------------------------------------------------------------------------
// Operadores logicos
// --------------------------------------------------------------------------

describe('Operadores logicos', () => {

    test('negacion: !', () => {
        expect(tokenize('!')[0].tokenType).toBe(TokenType.NEGATION);
    });

    test('! no se confunde con !=', () => {
        const tokens = tokenize('! !=');
        expect(tokens[0].tokenType).toBe(TokenType.NEGATION);
        expect(tokens[1].tokenType).toBe(TokenType.DIF);
    });

    test('and como keyword', () => {
        expect(tokenize('and')[0].tokenType).toBe(TokenType.AND);
    });

    test('or como keyword', () => {
        expect(tokenize('or')[0].tokenType).toBe(TokenType.OR);
    });

    test('multiples negaciones encadenadas: !!!!!!!!!!!!!false', () => {
        const tokens = tokenize('!!!!!!!!!!!!!false');
        const tipos  = tokens.map(t => t.tokenType);
        // 13 negaciones seguidas de FALSE
        expect(tipos).toHaveLength(14);
        expect(tipos.slice(0, 13).every(t => t === TokenType.NEGATION)).toBe(true);
        expect(tipos[13]).toBe(TokenType.FALSE);
    });
});


// --------------------------------------------------------------------------
// Delimitadores
// --------------------------------------------------------------------------

describe('Delimitadores', () => {

    test('coma: ,',           () => expect(tokenize(',')[0].tokenType).toBe(TokenType.COMMA));
    test('punto y coma: ;',   () => expect(tokenize(';')[0].tokenType).toBe(TokenType.SEMICOLON));
    test('parentesis izq: (', () => expect(tokenize('(')[0].tokenType).toBe(TokenType.LPAREN));
    test('parentesis der: )', () => expect(tokenize(')')[0].tokenType).toBe(TokenType.RPAREN));
    test('llave izq: {',      () => expect(tokenize('{')[0].tokenType).toBe(TokenType.LBRACE));
    test('llave der: }',      () => expect(tokenize('}')[0].tokenType).toBe(TokenType.RBRACE));
});


// --------------------------------------------------------------------------
// Literales numericos
// --------------------------------------------------------------------------

describe('Literales numericos', () => {

    test('entero simple: 42', () => {
        const tokens = tokenize('42');
        expect(tokens[0].tokenType).toBe(TokenType.INTEGER);
        expect(tokens[0].literal).toBe('42');
    });

    test('flotante: 3.14', () => {
        const tokens = tokenize('3.14');
        expect(tokens[0].tokenType).toBe(TokenType.FLOAT);
        expect(tokens[0].literal).toBe('3.14');
    });

    test('flotante: 10.5', () => {
        const tokens = tokenize('10.5');
        expect(tokens[0].tokenType).toBe(TokenType.FLOAT);
        expect(tokens[0].literal).toBe('10.5');
    });

    test('entero cero: 0', () => {
        expect(tokenize('0')[0].tokenType).toBe(TokenType.INTEGER);
    });

    test('flotante con varios decimales: 100.005', () => {
        const tokens = tokenize('100.005');
        expect(tokens[0].tokenType).toBe(TokenType.FLOAT);
        expect(tokens[0].literal).toBe('100.005');
    });

    test('punto sin digito despues no es flotante: 3.', () => {
        // 3. -> INTEGER '3' + ILLEGAL '.'
        const tokens = tokenize('3.');
        expect(tokens[0].tokenType).toBe(TokenType.INTEGER);
        expect(tokens[0].literal).toBe('3');
    });
});


// --------------------------------------------------------------------------
// Strings
// --------------------------------------------------------------------------

describe('Strings', () => {

    test('string simple', () => {
        const tokens = tokenize('"hola mundo"');
        expect(tokens[0].tokenType).toBe(TokenType.STRING);
        expect(tokens[0].literal).toBe('hola mundo');
    });

    test('string vacio', () => {
        const tokens = tokenize('""');
        expect(tokens[0].tokenType).toBe(TokenType.STRING);
        expect(tokens[0].literal).toBe('');
    });

    test('string con numeros', () => {
        const tokens = tokenize('"abc123"');
        expect(tokens[0].literal).toBe('abc123');
    });

    test('escape: salto de linea \\n', () => {
        const tokens = tokenize('"hola\\nmundo"');
        expect(tokens[0].literal).toBe('hola\nmundo');
    });

    test('escape: tabulacion \\t', () => {
        const tokens = tokenize('"col1\\tcol2"');
        expect(tokens[0].literal).toBe('col1\tcol2');
    });

    test('escape: comilla doble \\"', () => {
        const tokens = tokenize('"di \\"hola\\""');
        expect(tokens[0].literal).toBe('di "hola"');
    });

    test('escape: barra invertida \\\\', () => {
        const tokens = tokenize('"ruta\\\\archivo"');
        expect(tokens[0].literal).toBe('ruta\\archivo');
    });

    test('escape: retorno de carro \\r', () => {
        const tokens = tokenize('"linea\\rbase"');
        expect(tokens[0].literal).toBe('linea\rbase');
    });

    test('escape desconocido: conserva ambos caracteres', () => {
        const tokens = tokenize('"\\z"');
        expect(tokens[0].literal).toBe('\\z');
    });

    test('multiples escapes en un mismo string', () => {
        const tokens = tokenize('"a\\tb\\nc"');
        expect(tokens[0].literal).toBe('a\tb\nc');
    });

    test('concatenacion de strings con +', () => {
        const tokens = tokenize('"Hola" + " " + "Mundo"');
        const tipos  = tokens.map(t => t.tokenType);
        expect(tipos).toEqual([
            TokenType.STRING,
            TokenType.PLUS,
            TokenType.STRING,
            TokenType.PLUS,
            TokenType.STRING,
        ]);
    });

    test('comparacion de strings: "Laura" == "Laura"', () => {
        const tokens = tokenize('"Laura" == "Laura"');
        expect(tokens[0].tokenType).toBe(TokenType.STRING);
        expect(tokens[1].tokenType).toBe(TokenType.EQ);
        expect(tokens[2].tokenType).toBe(TokenType.STRING);
    });
});


// --------------------------------------------------------------------------
// Palabras reservadas
// --------------------------------------------------------------------------

describe('Palabras reservadas', () => {

    const keywords = [
        ['function', TokenType.FUNCTION],
        ['let',      TokenType.LET],
        ['return',   TokenType.RETURN],
        ['if',       TokenType.IF],
        ['elseif',   TokenType.ELSEIF],
        ['else',     TokenType.ELSE],
        ['while',    TokenType.WHILE],
        ['for',      TokenType.FOR],
        ['break',    TokenType.BREAK],
        ['continue', TokenType.CONTINUE],
        ['true',     TokenType.TRUE],
        ['false',    TokenType.FALSE],
        ['print',    TokenType.PRINT],
    ];

    test.each(keywords)('keyword: %s', (word, expectedType) => {
        const tokens = tokenize(word);
        expect(tokens[0].tokenType).toBe(expectedType);
        expect(tokens[0].literal).toBe(word);
    });
});


// --------------------------------------------------------------------------
// Identificadores
// --------------------------------------------------------------------------

describe('Identificadores', () => {

    test('identificador simple', () => {
        const tokens = tokenize('miVariable');
        expect(tokens[0].tokenType).toBe(TokenType.IDENTIFIER);
        expect(tokens[0].literal).toBe('miVariable');
    });

    test('identificador con guion bajo', () => {
        expect(tokenize('mi_variable')[0].tokenType).toBe(TokenType.IDENTIFIER);
    });

    test('identificador con digitos al final', () => {
        const tokens = tokenize('var1');
        expect(tokens[0].tokenType).toBe(TokenType.IDENTIFIER);
        expect(tokens[0].literal).toBe('var1');
    });

    test('identificador con guion bajo al inicio', () => {
        expect(tokenize('_privado')[0].tokenType).toBe(TokenType.IDENTIFIER);
    });
});


// --------------------------------------------------------------------------
// Comentarios
// --------------------------------------------------------------------------

describe('Comentarios', () => {

    test('comentario de linea completo es ignorado', () => {
        expect(tokenize('// esto no produce tokens')).toHaveLength(0);
    });

    test('comentario al final de una linea de codigo', () => {
        const tipos = tokenize('let x = 5; // comentario').map(t => t.tokenType);
        expect(tipos).toEqual([
            TokenType.LET,
            TokenType.IDENTIFIER,
            TokenType.ASSIGN,
            TokenType.INTEGER,
            TokenType.SEMICOLON,
        ]);
    });
});


// --------------------------------------------------------------------------
// Tokens ilegales
// --------------------------------------------------------------------------

describe('Tokens ilegales', () => {

    test('caracter no reconocido: @', () => {
        const tokens = tokenize('@');
        expect(tokens[0].tokenType).toBe(TokenType.ILLEGAL);
        expect(tokens[0].literal).toBe('@');
    });

    test('caracter no reconocido: #', () => {
        expect(tokenize('#')[0].tokenType).toBe(TokenType.ILLEGAL);
    });
});


// --------------------------------------------------------------------------
// Identificadores bloqueados
// --------------------------------------------------------------------------

describe('Identificadores bloqueados', () => {

    test('fib produce ILLEGAL_RESERVED', () => {
        const tokens = tokenize('fib');
        expect(tokens).toHaveLength(1);
        expect(tokens[0].tokenType).toBe(TokenType.ILLEGAL_RESERVED);
        expect(tokens[0].literal).toBe('fib');
    });

    test('fib bloqueado en definicion de funcion', () => {
        const tokens  = tokenize('let fib = function(n) { return n; };');
        const fibTok  = tokens.find(t => t.literal === 'fib');
        expect(fibTok.tokenType).toBe(TokenType.ILLEGAL_RESERVED);
    });

    test('fib bloqueado en llamada recursiva', () => {
        const tokens    = tokenize('fib(n - 1) + fib(n - 2)');
        const fibTokens = tokens.filter(t => t.literal === 'fib');
        expect(fibTokens).toHaveLength(2);
        fibTokens.forEach(t => expect(t.tokenType).toBe(TokenType.ILLEGAL_RESERVED));
    });

    test('fibonacci completo sigue siendo IDENTIFIER valido', () => {
        // solo el alias corto 'fib' esta bloqueado
        expect(tokenize('fibonacci')[0].tokenType).toBe(TokenType.IDENTIFIER);
    });
});


// --------------------------------------------------------------------------
// Programas completos (prueba final del interprete)
// --------------------------------------------------------------------------

describe('Programas completos', () => {

    test('declaracion de funcion con retorno', () => {
        const source = `
            function suma(a, b) {
                return a + b;
            }
        `;
        const tipos = tokenize(source).map(t => t.tokenType);
        expect(tipos).toEqual([
            TokenType.FUNCTION,
            TokenType.IDENTIFIER,  // suma
            TokenType.LPAREN,
            TokenType.IDENTIFIER,  // a
            TokenType.COMMA,
            TokenType.IDENTIFIER,  // b
            TokenType.RPAREN,
            TokenType.LBRACE,
            TokenType.RETURN,
            TokenType.IDENTIFIER,  // a
            TokenType.PLUS,
            TokenType.IDENTIFIER,  // b
            TokenType.SEMICOLON,
            TokenType.RBRACE,
        ]);
    });

    test('aritmetica con flotantes: 10.5 * 2', () => {
        const tipos = tokenize('let a = 10.5;').map(t => t.tokenType);
        expect(tipos).toEqual([
            TokenType.LET,
            TokenType.IDENTIFIER,
            TokenType.ASSIGN,
            TokenType.FLOAT,
            TokenType.SEMICOLON,
        ]);
    });

    test('condicional if / elseif / else', () => {
        const source = 'if (n > 0) { return "Positivo"; } elseif (n == 0) { return "Cero"; } else { return "Negativo"; }';
        const tipos  = tokenize(source).map(t => t.tokenType);
        expect(tipos).toContain(TokenType.IF);
        expect(tipos).toContain(TokenType.ELSEIF);
        expect(tipos).toContain(TokenType.ELSE);
    });

    test('bucle while con continue y break', () => {
        const source = `
            while (i < 10) {
                let i = i + 1;
                if (i % 2 != 0) { continue; }
                if (i > 8) { break; }
            }
        `;
        const tipos = tokenize(source).map(t => t.tokenType);
        expect(tipos).toContain(TokenType.WHILE);
        expect(tipos).toContain(TokenType.CONTINUE);
        expect(tipos).toContain(TokenType.BREAK);
    });

    test('bucle for', () => {
        const source = 'for (let j = 1; j <= 5; let j = j + 1) {}';
        const tipos  = tokenize(source).map(t => t.tokenType);
        expect(tipos[0]).toBe(TokenType.FOR);
        expect(tipos).toContain(TokenType.LTE);
    });

    test('funcion anonima asignada a variable (closure)', () => {
        const source = `
            let crear_multiplicador = function(factor) {
                return function(x) { return x * factor; };
            };
        `;
        const tokens  = tokenize(source);
        const fnCount = tokens.filter(t => t.tokenType === TokenType.FUNCTION).length;
        expect(fnCount).toBe(2); // funcion externa e interna
    });

    test('funcion recursiva (factorial)', () => {
        const source = `
            let fact = function(n) {
                if (n <= 1) { return 1; }
                return n * fact(n - 1);
            };
        `;
        const tokens = tokenize(source);
        expect(tokens.some(t => t.tokenType === TokenType.ILLEGAL)).toBe(false);
        expect(tokens.some(t => t.tokenType === TokenType.ILLEGAL_RESERVED)).toBe(false);
    });

    test('negativo unario como argumento: verificar_numero(-3)', () => {
        const tipos = tokenize('verificar_numero(-3)').map(t => t.tokenType);
        expect(tipos).toEqual([
            TokenType.IDENTIFIER,
            TokenType.LPAREN,
            TokenType.MINUS,
            TokenType.INTEGER,
            TokenType.RPAREN,
        ]);
    });

    test('prueba final completa: sin tokens ilegales (excepto fib)', () => {
        const source = `
            print("=== Pruebas Finales del Interprete ===");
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
            let muchos_bangs = !!!!!!!!!!!!!false;
            print(muchos_bangs);
        `;

        const tokens   = tokenize(source);
        const illegals = tokens.filter(t => t.tokenType === TokenType.ILLEGAL);
        expect(illegals).toHaveLength(0);
    });

    test('fib bloqueado en prueba final', () => {
        const source = `
            let fib = function(n) {
                if (n <= 1) { return n; }
                return fib(n - 1) + fib(n - 2);
            };
            print(fib(7));
        `;
        const tokens      = tokenize(source);
        const fibIllegals = tokens.filter(t => t.tokenType === TokenType.ILLEGAL_RESERVED);
        expect(fibIllegals.length).toBeGreaterThan(0);
        fibIllegals.forEach(t => expect(t.literal).toBe('fib'));
    });
});
