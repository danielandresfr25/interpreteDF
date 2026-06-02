// tokens.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Define todos los tipos de tokens que el lexer puede producir.
// Un token es la unidad minima de significado: un numero, un operador,
// una palabra clave, etc. El lexer convierte el codigo fuente en una
// secuencia de estos tokens para que el parser los pueda procesar.

const TokenType = Object.freeze({

    // Operadores aritmeticos
    PLUS:       'PLUS',       // +
    MINUS:      'MINUS',      // -
    MULTIPLY:   'MULTIPLY',   // *
    DIVISION:   'DIVISION',   // /
    MOD:        'MOD',        // %
    POW:        'POW',        // ^

    // Operadores de comparacion
    EQ:         'EQ',         // ==
    DIF:        'DIF',        // !=
    LT:         'LT',         // <
    LTE:        'LTE',        // <=
    GT:         'GT',         // >
    GTE:        'GTE',        // >=

    // Operadores logicos
    AND:        'AND',        // and
    OR:         'OR',         // or
    NEGATION:   'NEGATION',   // !

    // Asignacion
    ASSIGN:     'ASSIGN',     // =

    // Delimitadores
    COMMA:      'COMMA',      // ,
    SEMICOLON:  'SEMICOLON',  // ;
    LPAREN:     'LPAREN',     // (
    RPAREN:     'RPAREN',     // )
    LBRACE:     'LBRACE',     // {
    RBRACE:     'RBRACE',     // }

    // Literales
    INTEGER:    'INTEGER',    // ej: 42
    FLOAT:      'FLOAT',      // ej: 3.14
    STRING:     'STRING',     // ej: "hola"
    TRUE:       'TRUE',       // true
    FALSE:      'FALSE',      // false

    // Identificadores definidos por el usuario
    IDENTIFIER: 'IDENTIFIER',

    // Palabras reservadas del lenguaje
    FUNCTION:   'FUNCTION',   // function
    LET:        'LET',        // let
    RETURN:     'RETURN',     // return
    IF:         'IF',         // if
    ELSEIF:     'ELSEIF',     // elseif
    ELSE:       'ELSE',       // else
    WHILE:      'WHILE',      // while
    FOR:        'FOR',        // for
    BREAK:      'BREAK',      // break
    CONTINUE:   'CONTINUE',   // continue
    PRINT:      'PRINT',      // print

    // Tokens especiales
    EOF:              'EOF',              // fin del archivo
    ILLEGAL:          'ILLEGAL',          // caracter no reconocido
    ILLEGAL_RESERVED: 'ILLEGAL_RESERVED', // identificador explicitamente bloqueado
});


// Tabla de palabras reservadas.
// Si el identificador leido aparece aqui, se trata como keyword,
// no como nombre de variable o funcion.
const KEYWORDS = Object.freeze({
    'function': TokenType.FUNCTION,
    'let':      TokenType.LET,
    'return':   TokenType.RETURN,
    'if':       TokenType.IF,
    'elseif':   TokenType.ELSEIF,
    'else':     TokenType.ELSE,
    'while':    TokenType.WHILE,
    'for':      TokenType.FOR,
    'break':    TokenType.BREAK,
    'continue': TokenType.CONTINUE,
    'true':     TokenType.TRUE,
    'false':    TokenType.FALSE,
    'and':      TokenType.AND,
    'or':       TokenType.OR,
    'print':    TokenType.PRINT,
});


// Identificadores bloqueados.
// El lenguaje DaniFernandez no soporta estas funciones por diseno.
// El lexer los marca como ILLEGAL_RESERVED para que el interprete
// pueda lanzar un error descriptivo en lugar de fallar silenciosamente.
const BLOCKED_IDENTIFIERS = Object.freeze(new Set([
    'fib', // fibonacci no esta soportado en DaniFernandez
]));


// Recibe el literal leido por el lexer y decide su tipo de token.
// Orden de prioridad: bloqueado > keyword > identificador de usuario.
function lookupTokenType(literal) {
    if (BLOCKED_IDENTIFIERS.has(literal)) return TokenType.ILLEGAL_RESERVED;
    return KEYWORDS[literal] ?? TokenType.IDENTIFIER;
}


// Representa un token individual producido por el lexer.
// Cada token tiene un tipo (TokenType) y el texto original del codigo fuente.
//
// Ejemplo para la linea: let x = 5;
//   Token(LET, 'let')
//   Token(IDENTIFIER, 'x')
//   Token(ASSIGN, '=')
//   Token(INTEGER, '5')
//   Token(SEMICOLON, ';')
class Token {
    constructor(tokenType, literal) {
        this.tokenType = tokenType;
        this.literal   = literal;
    }

    toString() {
        return `Type: ${this.tokenType.padEnd(16)}  Literal: ${JSON.stringify(this.literal)}`;
    }

    equals(other) {
        return other instanceof Token &&
            this.tokenType === other.tokenType &&
            this.literal   === other.literal;
    }
}


module.exports = { TokenType, Token, lookupTokenType };
