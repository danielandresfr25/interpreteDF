// parser.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Segunda etapa del interprete. Toma la secuencia de tokens del Lexer
// y construye el AST (Arbol Sintactico Abstracto).
//
// Usa el algoritmo Pratt Parsing (Top-Down Operator Precedence):
// cada tipo de token tiene asociada una funcion de parseo prefix (cuando
// aparece al inicio de una expresion) y/o una funcion infix (cuando aparece
// entre dos expresiones). La precedencia decide cual operador "gana".
//
// Flujo:
//   Tokens -> [Parser] -> AST -> [Evaluador]

const { Lexer }      = require('./lexer');
const { TokenType }  = require('./tokens');
const ast            = require('./ast');


// --------------------------------------------------------------------------
// Tabla de precedencias
// --------------------------------------------------------------------------

// Los valores mas altos tienen mayor prioridad de evaluacion.
// Ejemplo: PRODUCT > SUM hace que 2 + 3 * 4 se evalue como 2 + (3 * 4).
const Precedence = Object.freeze({
    LOWEST:      1,
    OR:          2,
    AND:         3,
    EQUALS:      4,   // == !=
    LESSGREATER: 5,   // < <= > >=
    SUM:         6,   // + -
    PRODUCT:     7,   // * / %
    PREFIX:      8,   // -x !x
    POWER:       9,   // ^
    CALL:        10,  // f(x)
});

// Mapeo token -> precedencia para los operadores infijos
const PRECEDENCES = {
    [TokenType.OR]:       Precedence.OR,
    [TokenType.AND]:      Precedence.AND,
    [TokenType.EQ]:       Precedence.EQUALS,
    [TokenType.DIF]:      Precedence.EQUALS,
    [TokenType.LT]:       Precedence.LESSGREATER,
    [TokenType.LTE]:      Precedence.LESSGREATER,
    [TokenType.GT]:       Precedence.LESSGREATER,
    [TokenType.GTE]:      Precedence.LESSGREATER,
    [TokenType.PLUS]:     Precedence.SUM,
    [TokenType.MINUS]:    Precedence.SUM,
    [TokenType.MULTIPLY]: Precedence.PRODUCT,
    [TokenType.DIVISION]: Precedence.PRODUCT,
    [TokenType.MOD]:      Precedence.PRODUCT,
    [TokenType.POW]:      Precedence.POWER,
    [TokenType.LPAREN]:   Precedence.CALL,
};


// --------------------------------------------------------------------------
// Parser
// --------------------------------------------------------------------------

class Parser {

    constructor(lexer) {
        this._lexer        = lexer;
        this._errors       = [];
        this._currentToken = null;
        this._peekToken    = null;

        // Funciones de parseo para tokens en posicion prefix
        // (cuando el token aparece al INICIO de una expresion)
        this._prefixParseFns = {
            [TokenType.IDENTIFIER]: () => this._parseIdentifier(),
            [TokenType.INTEGER]:    () => this._parseIntegerLiteral(),
            [TokenType.FLOAT]:      () => this._parseFloatLiteral(),
            [TokenType.STRING]:     () => this._parseStringLiteral(),
            [TokenType.TRUE]:       () => this._parseBooleanLiteral(),
            [TokenType.FALSE]:      () => this._parseBooleanLiteral(),
            [TokenType.MINUS]:      () => this._parsePrefixExpression(),
            [TokenType.NEGATION]:   () => this._parsePrefixExpression(),
            [TokenType.LPAREN]:     () => this._parseGroupedExpression(),
            [TokenType.IF]:         () => this._parseIfExpression(),
            [TokenType.FUNCTION]:   () => this._parseFunctionLiteral(),
        };

        // Funciones de parseo para tokens en posicion infix
        // (cuando el token aparece ENTRE dos expresiones)
        this._infixParseFns = {
            [TokenType.PLUS]:     (left) => this._parseInfixExpression(left),
            [TokenType.MINUS]:    (left) => this._parseInfixExpression(left),
            [TokenType.MULTIPLY]: (left) => this._parseInfixExpression(left),
            [TokenType.DIVISION]: (left) => this._parseInfixExpression(left),
            [TokenType.MOD]:      (left) => this._parseInfixExpression(left),
            [TokenType.POW]:      (left) => this._parseInfixExpression(left),
            [TokenType.EQ]:       (left) => this._parseInfixExpression(left),
            [TokenType.DIF]:      (left) => this._parseInfixExpression(left),
            [TokenType.LT]:       (left) => this._parseInfixExpression(left),
            [TokenType.LTE]:      (left) => this._parseInfixExpression(left),
            [TokenType.GT]:       (left) => this._parseInfixExpression(left),
            [TokenType.GTE]:      (left) => this._parseInfixExpression(left),
            [TokenType.AND]:      (left) => this._parseInfixExpression(left),
            [TokenType.OR]:       (left) => this._parseInfixExpression(left),
            [TokenType.LPAREN]:   (left) => this._parseCallExpression(left),
        };

        // Avanza dos veces para llenar currentToken y peekToken
        this._advanceTokens();
        this._advanceTokens();
    }

    get errors() { return this._errors; }

    // Parsea el programa completo y retorna el nodo raiz del AST.
    parseProgram() {
        const program = new ast.Program();

        while (this._currentToken &&
               this._currentToken.tokenType !== TokenType.EOF) {
            const stmt = this._parseStatement();
            if (stmt !== null) program.statements.push(stmt);
            this._advanceTokens();
        }

        return program;
    }


    // --------------------------------------------------------------------------
    // Parseo de sentencias
    // --------------------------------------------------------------------------

    _parseStatement() {
        switch (this._currentToken.tokenType) {
            case TokenType.LET:      return this._parseLetStatement();
            case TokenType.RETURN:   return this._parseReturnStatement();
            case TokenType.PRINT:    return this._parsePrintStatement();
            case TokenType.WHILE:    return this._parseWhileStatement();
            case TokenType.FOR:      return this._parseForStatement();
            case TokenType.BREAK:    return this._parseBreakStatement();
            case TokenType.CONTINUE: return this._parseContinueStatement();
            default:                 return this._parseExpressionStatement();
        }
    }

    // let <nombre> = <expresion>;
    _parseLetStatement() {
        const token = this._currentToken;

        if (!this._expectedToken(TokenType.IDENTIFIER)) return null;

        const name = new ast.Identifier(
            this._currentToken,
            this._currentToken.literal
        );

        if (!this._expectedToken(TokenType.ASSIGN)) return null;

        this._advanceTokens();

        const value = this._parseExpression(Precedence.LOWEST);

        // Si el valor es una funcion, le asignamos el nombre de la variable.
        // Esto permite que la funcion se llame a si misma por nombre (recursion).
        if (value instanceof ast.FunctionLiteral) {
            value.name = name.value;
        }

        if (this._peekTokenIs(TokenType.SEMICOLON)) this._advanceTokens();

        return new ast.LetStatement(token, name, value);
    }

    // return <expresion>;
    _parseReturnStatement() {
        const token = this._currentToken;
        this._advanceTokens();
        const returnValue = this._parseExpression(Precedence.LOWEST);
        if (this._peekTokenIs(TokenType.SEMICOLON)) this._advanceTokens();
        return new ast.ReturnStatement(token, returnValue);
    }

    // print(<expresion>);
    _parsePrintStatement() {
        const token = this._currentToken;
        if (!this._expectedToken(TokenType.LPAREN)) return null;
        this._advanceTokens();
        const value = this._parseExpression(Precedence.LOWEST);
        if (!this._expectedToken(TokenType.RPAREN)) return null;
        if (this._peekTokenIs(TokenType.SEMICOLON)) this._advanceTokens();
        return new ast.PrintStatement(token, value);
    }

    // while (<condicion>) { <cuerpo> }
    _parseWhileStatement() {
        const token = this._currentToken;
        if (!this._expectedToken(TokenType.LPAREN)) return null;
        this._advanceTokens();
        const condition = this._parseExpression(Precedence.LOWEST);
        if (!this._expectedToken(TokenType.RPAREN)) return null;
        if (!this._expectedToken(TokenType.LBRACE)) return null;
        const body = this._parseBlockStatement();
        return new ast.WhileStatement(token, condition, body);
    }

    // for (<init>; <condicion>; <update>) { <cuerpo> }
    _parseForStatement() {
        const token = this._currentToken;
        if (!this._expectedToken(TokenType.LPAREN)) return null;

        // Inicializacion
        this._advanceTokens();
        let init = null;
        if (!this._currentTokenIs(TokenType.SEMICOLON)) {
            init = this._parseStatement();
        }
        if (!this._currentTokenIs(TokenType.SEMICOLON)) {
            if (!this._expectedToken(TokenType.SEMICOLON)) return null;
        }

        // Condicion
        this._advanceTokens();
        let condition = null;
        if (!this._currentTokenIs(TokenType.SEMICOLON)) {
            condition = this._parseExpression(Precedence.LOWEST);
        }
        if (!this._expectedToken(TokenType.SEMICOLON)) return null;

        // Actualizacion
        this._advanceTokens();
        let update = null;
        if (!this._currentTokenIs(TokenType.RPAREN)) {
            update = this._parseStatement();
        }
        if (!this._currentTokenIs(TokenType.RPAREN)) {
            if (!this._expectedToken(TokenType.RPAREN)) return null;
        }

        if (!this._expectedToken(TokenType.LBRACE)) return null;
        const body = this._parseBlockStatement();

        return new ast.ForStatement(token, init, condition, update, body);
    }

    _parseBreakStatement() {
        const token = this._currentToken;
        if (this._peekTokenIs(TokenType.SEMICOLON)) this._advanceTokens();
        return new ast.BreakStatement(token);
    }

    _parseContinueStatement() {
        const token = this._currentToken;
        if (this._peekTokenIs(TokenType.SEMICOLON)) this._advanceTokens();
        return new ast.ContinueStatement(token);
    }

    // Expresion usada como sentencia: miFuncion(x);
    _parseExpressionStatement() {
        const token      = this._currentToken;
        const expression = this._parseExpression(Precedence.LOWEST);
        if (this._peekTokenIs(TokenType.SEMICOLON)) this._advanceTokens();
        return new ast.ExpressionStatement(token, expression);
    }

    // Bloque { stmt; stmt; ... }
    _parseBlockStatement() {
        const block = new ast.BlockStatement(this._currentToken);
        this._advanceTokens(); // salta el '{'

        while (!this._currentTokenIs(TokenType.RBRACE) &&
               !this._currentTokenIs(TokenType.EOF)) {
            const stmt = this._parseStatement();
            if (stmt !== null) block.statements.push(stmt);
            this._advanceTokens();
        }

        return block;
    }


    // --------------------------------------------------------------------------
    // Parseo de expresiones (Pratt Parsing)
    // --------------------------------------------------------------------------

    // Corazon del Pratt Parser.
    // 1. Busca una funcion prefix para el token actual.
    // 2. Mientras el siguiente token tenga mayor precedencia, busca
    //    una funcion infix y la aplica sobre la expresion izquierda.
    _parseExpression(precedence) {
        const prefixFn = this._prefixParseFns[this._currentToken.tokenType];

        if (!prefixFn) {
            this._errors.push(
                `No se encontro funcion de parseo para ${this._currentToken.tokenType}`
            );
            return null;
        }

        let leftExpression = prefixFn();

        while (!this._peekTokenIs(TokenType.SEMICOLON) &&
               precedence < this._peekPrecedence()) {

            const infixFn = this._infixParseFns[this._peekToken.tokenType];
            if (!infixFn) return leftExpression;

            this._advanceTokens();
            leftExpression = infixFn(leftExpression);
        }

        return leftExpression;
    }


    // --------------------------------------------------------------------------
    // Funciones prefix
    // --------------------------------------------------------------------------

    _parseIdentifier() {
        return new ast.Identifier(
            this._currentToken,
            this._currentToken.literal
        );
    }

    _parseIntegerLiteral() {
        const value = parseInt(this._currentToken.literal, 10);
        if (isNaN(value)) {
            this._errors.push(`No se pudo parsear "${this._currentToken.literal}" como entero`);
            return null;
        }
        return new ast.IntegerLiteral(this._currentToken, value);
    }

    _parseFloatLiteral() {
        const value = parseFloat(this._currentToken.literal);
        if (isNaN(value)) {
            this._errors.push(`No se pudo parsear "${this._currentToken.literal}" como flotante`);
            return null;
        }
        return new ast.FloatLiteral(this._currentToken, value);
    }

    _parseStringLiteral() {
        return new ast.StringLiteral(
            this._currentToken,
            this._currentToken.literal
        );
    }

    _parseBooleanLiteral() {
        return new ast.BooleanLiteral(
            this._currentToken,
            this._currentToken.tokenType === TokenType.TRUE
        );
    }

    // -expr o !expr
    _parsePrefixExpression() {
        const token    = this._currentToken;
        const operator = this._currentToken.literal;
        this._advanceTokens();
        const right = this._parseExpression(Precedence.PREFIX);
        return new ast.PrefixExpression(token, operator, right);
    }

    // (expr)
    _parseGroupedExpression() {
        this._advanceTokens();
        const expression = this._parseExpression(Precedence.LOWEST);
        if (!this._expectedToken(TokenType.RPAREN)) return null;
        return expression;
    }

    // if (cond) { } elseif (c) { } else { }
    _parseIfExpression() {
        const token = this._currentToken;

        if (!this._expectedToken(TokenType.LPAREN)) return null;
        this._advanceTokens();
        const condition = this._parseExpression(Precedence.LOWEST);
        if (!this._expectedToken(TokenType.RPAREN)) return null;
        if (!this._expectedToken(TokenType.LBRACE)) return null;
        const consequence = this._parseBlockStatement();

        const alternatives = [];
        while (this._peekTokenIs(TokenType.ELSEIF)) {
            this._advanceTokens();
            if (!this._expectedToken(TokenType.LPAREN)) return null;
            this._advanceTokens();
            const altCondition = this._parseExpression(Precedence.LOWEST);
            if (!this._expectedToken(TokenType.RPAREN)) return null;
            if (!this._expectedToken(TokenType.LBRACE)) return null;
            const altBlock = this._parseBlockStatement();
            alternatives.push({ condition: altCondition, block: altBlock });
        }

        let elseBlock = null;
        if (this._peekTokenIs(TokenType.ELSE)) {
            this._advanceTokens();
            if (!this._expectedToken(TokenType.LBRACE)) return null;
            elseBlock = this._parseBlockStatement();
        }

        return new ast.IfExpression(token, condition, consequence, alternatives, elseBlock);
    }

    // function(params) { body }
    _parseFunctionLiteral() {
        const token = this._currentToken;
        if (!this._expectedToken(TokenType.LPAREN)) return null;
        const parameters = this._parseFunctionParameters();
        if (!this._expectedToken(TokenType.LBRACE)) return null;
        const body = this._parseBlockStatement();
        return new ast.FunctionLiteral(token, parameters, body);
    }

    _parseFunctionParameters() {
        const params = [];
        if (this._peekTokenIs(TokenType.RPAREN)) {
            this._advanceTokens();
            return params;
        }
        this._advanceTokens();
        params.push(new ast.Identifier(
            this._currentToken,
            this._currentToken.literal
        ));
        while (this._peekTokenIs(TokenType.COMMA)) {
            this._advanceTokens();
            this._advanceTokens();
            params.push(new ast.Identifier(
                this._currentToken,
                this._currentToken.literal
            ));
        }
        if (!this._expectedToken(TokenType.RPAREN)) return [];
        return params;
    }


    // --------------------------------------------------------------------------
    // Funciones infix
    // --------------------------------------------------------------------------

    // left OP right
    _parseInfixExpression(left) {
        const token      = this._currentToken;
        const operator   = this._currentToken.literal;
        const precedence = this._currentPrecedence();
        this._advanceTokens();
        const right = this._parseExpression(precedence);
        return new ast.InfixExpression(token, left, operator, right);
    }

    // funcion(arg1, arg2)
    _parseCallExpression(func) {
        const token = this._currentToken;
        const args  = this._parseCallArguments();
        return new ast.CallExpression(token, func, args);
    }

    _parseCallArguments() {
        const args = [];
        if (this._peekTokenIs(TokenType.RPAREN)) {
            this._advanceTokens();
            return args;
        }
        this._advanceTokens();
        const first = this._parseExpression(Precedence.LOWEST);
        if (first) args.push(first);
        while (this._peekTokenIs(TokenType.COMMA)) {
            this._advanceTokens();
            this._advanceTokens();
            const arg = this._parseExpression(Precedence.LOWEST);
            if (arg) args.push(arg);
        }
        if (!this._expectedToken(TokenType.RPAREN)) return [];
        return args;
    }


    // --------------------------------------------------------------------------
    // Utilidades de tokens
    // --------------------------------------------------------------------------

    _advanceTokens() {
        this._currentToken = this._peekToken;
        this._peekToken    = this._lexer.nextToken();
    }

    _currentTokenIs(type) {
        return this._currentToken && this._currentToken.tokenType === type;
    }

    _peekTokenIs(type) {
        return this._peekToken && this._peekToken.tokenType === type;
    }

    // Verifica que el siguiente token sea del tipo esperado y avanza.
    // Si no coincide, registra un error y retorna false.
    _expectedToken(type) {
        if (this._peekTokenIs(type)) {
            this._advanceTokens();
            return true;
        }
        this._errors.push(
            `Se esperaba ${type}, pero se obtuvo ${this._peekToken ? this._peekToken.tokenType : 'null'}`
        );
        return false;
    }

    _currentPrecedence() {
        return PRECEDENCES[this._currentToken.tokenType] || Precedence.LOWEST;
    }

    _peekPrecedence() {
        return PRECEDENCES[this._peekToken ? this._peekToken.tokenType : null] || Precedence.LOWEST;
    }
}

module.exports = { Parser, Precedence };
