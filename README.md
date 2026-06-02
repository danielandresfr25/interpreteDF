# interpreteDF — Rama: parser

Lenguaje: DaniFernandez (.df)
Autor: Daniel Fernandez

Esta rama contiene las dos primeras etapas del interprete:
el analizador lexico (Lexer) y el analizador sintactico (Parser).

---

## Estructura

```
interpreteDF/
├── src/
│   ├── tokens.js   - tipos de tokens y clase Token
│   ├── lexer.js    - analizador lexico
│   ├── ast.js      - nodos del arbol sintactico abstracto
│   └── parser.js   - analizador sintactico (Pratt Parsing)
├── test/
│   ├── lexer.test.js   - tests del lexer (79 tests)
│   └── parser.test.js  - tests del parser
├── repl.js         - REPL interactivo (modos: parser, lexer)
└── package.json
```

## Ramas del proyecto

| Rama      | Contenido                              |
|-----------|----------------------------------------|
| lexer     | analizador lexico                      |
| parser    | lexer + analizador sintactico (esta)   |
| evaluador | interprete completo                    |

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

## Flujo del Parser

```
Codigo fuente
    |
    v
Lexer (tokens.js + lexer.js)
    |
    v
Parser (parser.js)  <-- esta etapa
    |
    v
AST (ast.js)
```

## Nodos del AST

| Nodo               | Descripcion                        |
|--------------------|------------------------------------|
| Program            | raiz del arbol                     |
| LetStatement       | let x = expr;                      |
| ReturnStatement    | return expr;                       |
| PrintStatement     | print(expr);                       |
| WhileStatement     | while (cond) { }                   |
| ForStatement       | for (init; cond; update) { }       |
| BreakStatement     | break;                             |
| ContinueStatement  | continue;                          |
| IfExpression       | if / elseif / else                 |
| FunctionLiteral    | function(params) { }               |
| CallExpression     | funcion(args)                      |
| InfixExpression    | left OP right                      |
| PrefixExpression   | OP expr                            |
| Identifier         | nombre de variable                 |
| IntegerLiteral     | 42                                 |
| FloatLiteral       | 3.14                               |
| StringLiteral      | "hola"                             |
| BooleanLiteral     | true / false                       |
