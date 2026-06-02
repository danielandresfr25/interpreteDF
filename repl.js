// repl.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// REPL (Read-Eval-Print Loop) del lexer.
// Lee una linea de codigo, la tokeniza y muestra los tokens producidos.
// Los errores lexicos se reportan separados de los tokens validos.
// Para salir escribir: salir()

const readline = require('readline');
const { Lexer }            = require('./src/lexer');
const { Token, TokenType } = require('./src/tokens');

// Tokens que representan errores lexicos
const ERROR_TYPES = new Set([
    TokenType.ILLEGAL,
    TokenType.ILLEGAL_RESERVED,
]);

// Mensajes descriptivos para cada tipo de error lexico
function errorMessage(tok) {
    if (tok.tokenType === TokenType.ILLEGAL) {
        return `[ERROR LEXICO]    Caracter no reconocido: '${tok.literal}'`;
    }
    if (tok.tokenType === TokenType.ILLEGAL_RESERVED) {
        return `[ERROR RESERVADO] Identificador bloqueado: '${tok.literal}' no esta soportado en DaniFernandez`;
    }
    return `[ERROR] ${tok.literal}`;
}

function startRepl() {
    const rl = readline.createInterface({
        input:  process.stdin,
        output: process.stdout,
        prompt: '>> ',
    });

    console.log('------------------------------------------------');
    console.log('  DaniFernandez (.df) - Lexer REPL');
    console.log('  Autor: Daniel Fernandez');
    console.log('------------------------------------------------');
    console.log('  Ingresa codigo y veras los tokens generados.');
    console.log('  Para salir: salir()');
    console.log('------------------------------------------------\n');

    rl.prompt();

    rl.on('line', (source) => {
        if (source.trim() === 'salir()') {
            console.log('Saliendo...');
            rl.close();
            return;
        }

        if (source.trim() === '') {
            rl.prompt();
            return;
        }

        const lexer  = new Lexer(source);
        const tokens = [];
        const errors = [];

        // recolectar todos los tokens antes de imprimir
        let tok;
        while ((tok = lexer.nextToken()).tokenType !== TokenType.EOF) {
            if (ERROR_TYPES.has(tok.tokenType)) {
                errors.push(tok);
            } else {
                tokens.push(tok);
            }
        }

        // imprimir tokens validos
        if (tokens.length > 0) {
            console.log('Tokens:');
            tokens.forEach(t => console.log('  ' + t.toString()));
        }

        // imprimir errores lexicos de forma destacada
        if (errors.length > 0) {
            console.log('');
            console.log('Errores lexicos:');
            errors.forEach(t => console.log('  ' + errorMessage(t)));
        }

        console.log('');
        rl.prompt();
    });

    rl.on('close', () => process.exit(0));
}

startRepl();
