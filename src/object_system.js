// object_system.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// Define todos los tipos de valores que el lenguaje maneja en tiempo de ejecucion.
// El evaluador produce y consume estos objetos al recorrer el AST.
//
// Tipos concretos:
//   DFInteger     -> 42, -7, 0
//   DFFloat       -> 3.14, -0.5
//   DFBoolean     -> true, false
//   DFString      -> "hola mundo"
//   DFNull        -> ausencia de valor
//   DFFunction    -> funcion con parametros, cuerpo y entorno de cierre
//   ReturnValue   -> envuelve un valor para propagar un return
//   DFError       -> error en tiempo de ejecucion
//   BreakSignal   -> senal de control para break
//   ContinueSignal-> senal de control para continue


const ObjectType = Object.freeze({
    INTEGER:  'INTEGER',
    FLOAT:    'FLOAT',
    BOOLEAN:  'BOOLEAN',
    STRING:   'STRING',
    NULL:     'NULL',
    FUNCTION: 'FUNCTION',
    RETURN:   'RETURN',
    ERROR:    'ERROR',
    BREAK:    'BREAK',
    CONTINUE: 'CONTINUE',
});


// Valor entero: 42, -7, 0
class DFInteger {
    constructor(value) { this.value = value; }
    get type() { return ObjectType.INTEGER; }
    inspect() { return String(this.value); }
    toString() { return this.inspect(); }
}

// Valor decimal: 3.14, 10.5
// Se muestra sin notacion cientifica cuando es posible.
class DFFloat {
    constructor(value) { this.value = value; }
    get type() { return ObjectType.FLOAT; }
    inspect() {
        // Evitar cosas como 1e-7; mostrar numero limpio
        let s = String(this.value);
        // Si no tiene punto y no tiene 'e', agregar .0 para distinguir de entero
        if (!s.includes('.') && !s.includes('e')) s += '.0';
        return s;
    }
    toString() { return this.inspect(); }
}

// Valor booleano: true o false
// El evaluador usa los singletons TRUE y FALSE en lugar de crear nuevos objetos.
class DFBoolean {
    constructor(value) { this.value = value; }
    get type() { return ObjectType.BOOLEAN; }
    inspect() { return this.value ? 'true' : 'false'; }
    toString() { return this.inspect(); }
}

// Cadena de texto
class DFString {
    constructor(value) { this.value = value; }
    get type() { return ObjectType.STRING; }
    inspect() { return this.value; }
    toString() { return this.inspect(); }
}

// Ausencia de valor (null)
class DFNull {
    get type() { return ObjectType.NULL; }
    inspect() { return 'null'; }
    toString() { return this.inspect(); }
}

// Objeto funcion (closure).
// Guarda parametros, cuerpo y el entorno lexico donde fue definida.
class DFFunction {
    constructor(parameters, body, env, name = '') {
        this.parameters = parameters;  // [Identifier]
        this.body       = body;        // BlockStatement
        this.env        = env;         // Environment al momento de la definicion
        this.name       = name;        // nombre asignado con let (para recursion)
    }
    get type() { return ObjectType.FUNCTION; }
    inspect() {
        const params  = this.parameters.map(p => p.toString()).join(', ');
        const nameStr = this.name ? ` ${this.name}` : '';
        return `function${nameStr}(${params}) { ... }`;
    }
    toString() { return this.inspect(); }
}

// Envuelve el valor real de un return para propagarlo por el call stack.
// El evaluador lo desenvuelve al salir de la funcion que lo emitio.
class ReturnValue {
    constructor(value) { this.value = value; }
    get type() { return ObjectType.RETURN; }
    inspect() { return this.value.inspect(); }
    toString() { return this.inspect(); }
}

// Error en tiempo de ejecucion.
// Se propaga hacia arriba como ReturnValue hasta que alguien lo capture.
class DFError {
    constructor(message) { this.message = message; }
    get type() { return ObjectType.ERROR; }
    inspect() { return `ERROR: ${this.message}`; }
    toString() { return this.inspect(); }
}

// Senal interna para propagar break desde el cuerpo de un bucle.
class BreakSignal {
    get type() { return ObjectType.BREAK; }
    inspect() { return 'break'; }
    toString() { return this.inspect(); }
}

// Senal interna para propagar continue desde el cuerpo de un bucle.
class ContinueSignal {
    get type() { return ObjectType.CONTINUE; }
    inspect() { return 'continue'; }
    toString() { return this.inspect(); }
}


// Singletons globales: se reutilizan en lugar de crear objetos nuevos
// en cada evaluacion de un booleano o null.
const TRUE           = new DFBoolean(true);
const FALSE          = new DFBoolean(false);
const NULL_OBJ       = new DFNull();
const BREAK_SIGNAL   = new BreakSignal();
const CONTINUE_SIGNAL = new ContinueSignal();


module.exports = {
    ObjectType,
    DFInteger, DFFloat, DFBoolean, DFString, DFNull,
    DFFunction, ReturnValue, DFError,
    BreakSignal, ContinueSignal,
    TRUE, FALSE, NULL_OBJ, BREAK_SIGNAL, CONTINUE_SIGNAL,
};
