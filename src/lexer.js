// lexer.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Primera etapa del interprete. Lee el codigo fuente caracter a caracter
// y lo convierte en una secuencia de tokens que el parser va a consumir.
//
// Ejemplo:
//   entrada:  let x = 10 + 5;
//   salida:   [LET 'let'] [IDENTIFIER 'x'] [ASSIGN '='] [INTEGER '10']
//             [PLUS '+'] [INTEGER '5'] [SEMICOLON ';'] [EOF '']

const { Token, TokenType, lookupTokenType } = require('./tokens');


class Lexer {

    // source: string con el codigo fuente completo a analizar
    constructor(source) {
        this._source       = source;
        this._character    = '';   // caracter actual bajo analisis
        this._position     = 0;   // posicion del caracter actual
        this._readPosition = 0;   // posicion del proximo caracter (look-ahead)

        this._readCharacter(); // carga el primer caracter
    }


    // --------------------------------------------------------------------------
    // API publica
    // --------------------------------------------------------------------------

    // Retorna el siguiente token del codigo fuente.
    // Llamar repetidamente hasta obtener TokenType.EOF.
    nextToken() {
        this._skipWhitespaceAndComments();

        let token;

        switch (this._character) {

            case '':
                token = new Token(TokenType.EOF, '');
                break;

            // operadores aritmeticos
            case '+': token = new Token(TokenType.PLUS,     this._character); break;
            case '-': token = new Token(TokenType.MINUS,    this._character); break;
            case '*': token = new Token(TokenType.MULTIPLY, this._character); break;
            case '/': token = new Token(TokenType.DIVISION, this._character); break;
            case '%': token = new Token(TokenType.MOD,      this._character); break;
            case '^': token = new Token(TokenType.POW,      this._character); break;

            // = puede ser asignacion o igualdad ==
            case '=':
                if (this._peekCharacter() === '=') {
                    token = this._makeTwoCharacterToken(TokenType.EQ);
                } else {
                    token = new Token(TokenType.ASSIGN, this._character);
                }
                break;

            // ! puede ser negacion o distinto !=
            case '!':
                if (this._peekCharacter() === '=') {
                    token = this._makeTwoCharacterToken(TokenType.DIF);
                } else {
                    token = new Token(TokenType.NEGATION, this._character);
                }
                break;

            // < puede ser menor o menor-igual <=
            case '<':
                if (this._peekCharacter() === '=') {
                    token = this._makeTwoCharacterToken(TokenType.LTE);
                } else {
                    token = new Token(TokenType.LT, this._character);
                }
                break;

            // > puede ser mayor o mayor-igual >=
            case '>':
                if (this._peekCharacter() === '=') {
                    token = this._makeTwoCharacterToken(TokenType.GTE);
                } else {
                    token = new Token(TokenType.GT, this._character);
                }
                break;

            // delimitadores
            case ',': token = new Token(TokenType.COMMA,     this._character); break;
            case ';': token = new Token(TokenType.SEMICOLON, this._character); break;
            case '(': token = new Token(TokenType.LPAREN,    this._character); break;
            case ')': token = new Token(TokenType.RPAREN,    this._character); break;
            case '{': token = new Token(TokenType.LBRACE,    this._character); break;
            case '}': token = new Token(TokenType.RBRACE,    this._character); break;

            // string literal entre comillas dobles
            case '"': {
                const content = this._readString();
                return new Token(TokenType.STRING, content);
            }

            default:
                // identificador o palabra reservada
                if (this._isLetter(this._character)) {
                    const literal    = this._readIdentifier();
                    const tokenType  = lookupTokenType(literal);
                    return new Token(tokenType, literal);
                }

                // numero entero o flotante
                if (this._isDigit(this._character)) {
                    const { literal, tokenType } = this._readNumber();
                    return new Token(tokenType, literal);
                }

                // caracter no reconocido por el lenguaje
                token = new Token(TokenType.ILLEGAL, this._character);
        }

        this._readCharacter();
        return token;
    }


    // --------------------------------------------------------------------------
    // Metodos internos
    // --------------------------------------------------------------------------

    // Avanza una posicion en el codigo fuente.
    // Cuando se llega al final, _character queda como '' (EOF).
    _readCharacter() {
        if (this._readPosition >= this._source.length) {
            this._character = '';
        } else {
            this._character = this._source[this._readPosition];
        }
        this._position     = this._readPosition;
        this._readPosition += 1;
    }

    // Devuelve el siguiente caracter sin avanzar la posicion.
    // Se usa para decidir si un token tiene dos caracteres (==, !=, <=, >=).
    _peekCharacter() {
        if (this._readPosition >= this._source.length) return '';
        return this._source[this._readPosition];
    }

    // Construye un token de dos caracteres usando el actual y el siguiente.
    // Ejemplo: estamos en '=' y el siguiente es '=' -> produce '=='.
    _makeTwoCharacterToken(tokenType) {
        const first = this._character;
        this._readCharacter();
        const second = this._character;
        return new Token(tokenType, `${first}${second}`);
    }

    // Salta espacios, tabs, saltos de linea y comentarios de linea (//).
    // Un comentario empieza con // y se extiende hasta el fin de la linea.
    _skipWhitespaceAndComments() {
        while (true) {
            if (/^\s$/.test(this._character)) {
                this._readCharacter();
            } else if (this._character === '/' && this._peekCharacter() === '/') {
                while (this._character !== '\n' && this._character !== '') {
                    this._readCharacter();
                }
            } else {
                break;
            }
        }
    }

    // Un identificador puede contener letras (a-z, A-Z) y guion bajo.
    // Los digitos se permiten en posiciones que no sean la primera.
    _isLetter(ch) {
        return /^[a-zA-Z_]$/.test(ch);
    }

    _isDigit(ch) {
        return /^[0-9]$/.test(ch);
    }

    // Lee una secuencia de letras, digitos y guiones bajos.
    // Deja _character apuntando al primer caracter que no pertenece al identificador.
    _readIdentifier() {
        const start = this._position;
        while (this._isLetter(this._character) || this._isDigit(this._character)) {
            this._readCharacter();
        }
        return this._source.slice(start, this._position);
    }

    // Lee un numero entero o decimal.
    // Si encuentra un punto seguido de digitos lo trata como FLOAT,
    // de lo contrario es INTEGER.
    _readNumber() {
        const start = this._position;
        let tokenType = TokenType.INTEGER;

        while (this._isDigit(this._character)) {
            this._readCharacter();
        }

        if (this._character === '.' && this._isDigit(this._peekCharacter())) {
            tokenType = TokenType.FLOAT;
            this._readCharacter(); // consume el punto
            while (this._isDigit(this._character)) {
                this._readCharacter();
            }
        }

        return { literal: this._source.slice(start, this._position), tokenType };
    }

    // Lee el contenido entre comillas dobles y aplica secuencias de escape.
    // Asume que _character es '"' al momento de ser llamado.
    // Retorna el contenido sin las comillas.
    //
    // Secuencias de escape soportadas:
    //   \"  ->  "
    //   \\  ->  \
    //   \n  ->  salto de linea
    //   \t  ->  tabulacion
    //   \r  ->  retorno de carro
    //   \x  ->  \x  (secuencia desconocida: se conserva tal cual)
    _readString() {
        this._readCharacter(); // salta la comilla de apertura
        let result = '';

        while (this._character !== '"' && this._character !== '') {
            if (this._character === '\\') {
                this._readCharacter(); // consume la barra
                switch (this._character) {
                    case '"':  result += '"';  break;
                    case '\\': result += '\\'; break;
                    case 'n':  result += '\n'; break;
                    case 't':  result += '\t'; break;
                    case 'r':  result += '\r'; break;
                    default:
                        result += '\\' + this._character;
                }
            } else {
                result += this._character;
            }
            this._readCharacter();
        }

        this._readCharacter(); // salta la comilla de cierre
        return result;
    }
}


module.exports = { Lexer };
