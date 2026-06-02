# interpreteDF

Interprete del lenguaje DaniFernandez (.df).  
Autor: Daniel Fernandez

---

## Estructura del proyecto

```
interpreteDF/
├── src/
│   ├── tokens.js       - tipos de tokens y clase Token
│   └── lexer.js        - analizador lexico
├── test/
│   └── lexer.test.js   - tests del lexer (Jest)
├── repl.js             - REPL interactivo
└── package.json
```

## Ramas

| Rama       | Contenido                        |
|------------|----------------------------------|
| main       | version estable / entregas       |
| lexer      | analizador lexico                |
| parser     | analizador sintactico (pendiente)|
| evaluador  | evaluador / interprete (pendiente)|

## Instalacion

```bash
npm install
```

## Uso

REPL interactivo:
```bash
npm start
```

Correr tests:
```bash
npm test
```

## Tokens del lenguaje

| Categoria          | Tokens                                              |
|--------------------|-----------------------------------------------------|
| Aritmeticos        | `+` `-` `*` `/` `%` `^`                           |
| Comparacion        | `==` `!=` `<` `<=` `>` `>=`                       |
| Logicos            | `and` `or` `!`                                     |
| Asignacion         | `=`                                                 |
| Delimitadores      | `,` `;` `(` `)` `{` `}`                           |
| Literales          | enteros, flotantes, strings, `true`, `false`       |
| Keywords           | `let` `function` `return` `if` `elseif` `else` `while` `for` `break` `continue` `print` |
| Comentarios        | `// comentario` (ignorados por el lexer)           |
| Bloqueados         | `fib` (ILLEGAL_RESERVED - no soportado)            |

## Escape sequences en strings

| Secuencia | Resultado           |
|-----------|---------------------|
| `\"`      | comilla doble       |
| `\\`      | barra invertida     |
| `\n`      | salto de linea      |
| `\t`      | tabulacion          |
| `\r`      | retorno de carro    |
