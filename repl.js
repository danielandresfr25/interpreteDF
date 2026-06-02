// repl.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// REPL de la etapa del Parser.
// Modos disponibles:
//   parser (por defecto) - muestra el AST generado
//   lexer  - muestra los tokens generados
// Para salir: salir()
// Para cambiar de modo: modo()

const readline = require('readline');
const { Lexer }   = require('./src/lexer');
const { Parser }  = require('./src/parser');
const { TokenType } = require('./src/tokens');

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

// Imprime el AST con indentacion para que sea legible.
// Recorre los nodos del programa y los muestra con su toString().
function printAST(program) {
    console.log('AST (' + program.statements.length + ' sentencia(s)):');
    program.statements.forEach((stmt, i) => {
        console.log(`  [${i + 1}] ${stmt.constructor.name}`);
        console.log(`      ${stmt.toString()}`);
    });
}

const MODES = ['parser', 'lexer'];

function startRepl() {
    const rl = readline.createInterface({
        input:  process.stdin,
        output: process.stdout,
        prompt: '>> ',
    });

    console.log('------------------------------------------------');
    console.log('  DaniFernandez (.df) - Parser REPL');
    console.log('  Autor: Daniel Fernandez');
    console.log('------------------------------------------------');
    console.log('  Comandos: salir() | modo()');
    console.log('  Modo actual: parser');
    console.log('------------------------------------------------\n');

    let currentMode = 'parser';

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

        } else {
            const lexer   = new Lexer(source);
            const parser  = new Parser(lexer);
            const program = parser.parseProgram();

            if (parser.errors.length > 0) {
                console.log('Errores de parseo:');
                parser.errors.forEach(e => console.log('  ' + e));
            } else {
                printAST(program);
            }
        }

        console.log('');
        rl.prompt();
    });

    rl.on('close', () => process.exit(0));
}

startRepl();
