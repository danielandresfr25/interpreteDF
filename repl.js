// repl.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// REPL (Read-Eval-Print Loop) del interprete completo.
// Modos disponibles:
//   eval   (por defecto) - evalua el codigo y muestra el resultado
//   lexer  - muestra los tokens generados
//   parser - muestra los errores de parseo si los hay
// Para salir: salir()
// Para cambiar de modo: modo()

const readline = require('readline');
const { Lexer }       = require('./src/lexer');
const { Parser }      = require('./src/parser');
const { evaluate }    = require('./src/evaluator');
const { Environment } = require('./src/environment');
const { TokenType }   = require('./src/tokens');
const { ObjectType, NULL_OBJ, DFError } = require('./src/object_system');

const ERROR_TYPES = new Set([
    TokenType.ILLEGAL,
    TokenType.ILLEGAL_RESERVED,
]);

function errorMessage(tok) {
    if (tok.tokenType === TokenType.ILLEGAL)
        return `[ERROR LEXICO]    Caracter no reconocido: '${tok.literal}'`;
    if (tok.tokenType === TokenType.ILLEGAL_RESERVED)
        return `[ERROR RESERVADO] '${tok.literal}' no esta soportado en DaniFernandez`;
    return `[ERROR] ${tok.literal}`;
}

const MODES = ['eval', 'lexer', 'parser'];

function startRepl() {
    const rl = readline.createInterface({
        input:  process.stdin,
        output: process.stdout,
        prompt: '>> ',
    });

    console.log('------------------------------------------------');
    console.log('  DaniFernandez (.df) - Interprete REPL');
    console.log('  Autor: Daniel Fernandez');
    console.log('------------------------------------------------');
    console.log('  Comandos: salir() | modo()');
    console.log('  Modo actual: eval');
    console.log('------------------------------------------------\n');

    let currentMode = 'eval';
    const globalEnv = new Environment();

    rl.prompt();

    rl.on('line', (source) => {
        source = source.trim();
        if (!source) { rl.prompt(); return; }

        if (source === 'salir()') {
            console.log('Saliendo...');
            rl.close();
            return;
        }

        if (source === 'modo()') {
            const idx = MODES.indexOf(currentMode);
            currentMode = MODES[(idx + 1) % MODES.length];
            console.log(`Modo: ${currentMode}\n`);
            rl.prompt();
            return;
        }

        if (currentMode === 'lexer') {
            const lexer  = new Lexer(source);
            const tokens = [];
            const errors = [];
            let tok;
            while ((tok = lexer.nextToken()).tokenType !== TokenType.EOF) {
                if (ERROR_TYPES.has(tok.tokenType)) errors.push(tok);
                else tokens.push(tok);
            }
            if (tokens.length) {
                console.log('Tokens:');
                tokens.forEach(t => console.log('  ' + t.toString()));
            }
            if (errors.length) {
                console.log('Errores lexicos:');
                errors.forEach(t => console.log('  ' + errorMessage(t)));
            }

        } else if (currentMode === 'parser') {
            const lexer   = new Lexer(source);
            const parser  = new Parser(lexer);
            parser.parseProgram();
            if (parser.errors.length) {
                console.log('Errores de parseo:');
                parser.errors.forEach(e => console.log('  ' + e));
            } else {
                console.log('Parseo OK, sin errores.');
            }

        } else {
            // modo eval - interprete completo
            const lexer   = new Lexer(source);
            const parser  = new Parser(lexer);
            const program = parser.parseProgram();

            if (parser.errors.length) {
                console.log('Errores de parseo:');
                parser.errors.forEach(e => console.log('  ' + e));
                rl.prompt();
                return;
            }

            const result = evaluate(program, globalEnv);

            if (result && result instanceof DFError) {
                console.log(result.inspect());
            } else if (result && result !== NULL_OBJ && result.type !== ObjectType.NULL) {
                console.log(result.inspect());
            }
        }

        console.log('');
        rl.prompt();
    });

    rl.on('close', () => process.exit(0));
}

startRepl();
