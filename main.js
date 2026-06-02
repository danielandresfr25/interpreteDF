// main.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Punto de entrada para ejecutar archivos .df desde la linea de comandos.
// Uso: node main.js <archivo.df>
// Ejemplo: node main.js prueba_final.df

const fs = require('fs');
const { Lexer }       = require('./src/lexer');
const { Parser }      = require('./src/parser');
const { evaluate }    = require('./src/evaluator');
const { Environment } = require('./src/environment');

const args = process.argv.slice(2);

if (args.length === 0) {
    console.log('Uso: node main.js <archivo.df>');
    console.log('Para el REPL interactivo: node repl.js');
    process.exit(1);
}

const filePath = args[0];

if (!fs.existsSync(filePath)) {
    console.error(`Archivo no encontrado: ${filePath}`);
    process.exit(1);
}

const source = fs.readFileSync(filePath, 'utf8');
const lexer  = new Lexer(source);
const parser = new Parser(lexer);
const program = parser.parseProgram();

if (parser.errors.length > 0) {
    console.error('Errores de parseo:');
    parser.errors.forEach(e => console.error('  ' + e));
    process.exit(1);
}

const env    = new Environment();
const result = evaluate(program, env);

if (result && result.type === 'ERROR') {
    console.error(result.inspect());
    process.exit(1);
}
