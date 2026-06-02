// environment.js
// Lenguaje: DaniFernandez (.df)
// Autor: Daniel Fernandez
//
// El Environment almacena los valores de las variables en tiempo de ejecucion.
// Implementa alcance lexico (lexical scoping) mediante una cadena de entornos:
// cada entorno hijo apunta al entorno externo donde fue creado.
//
// Cuando se llama una funcion, se crea un entorno nuevo que hereda del entorno
// donde la funcion fue definida. Eso es lo que permite los closures.
//
// Ejemplo:
//   globalEnv  ->  { x: 10 }
//   funcEnv    ->  { y: 5, outer: globalEnv }
//   funcEnv.get('x') -> 10  (encontrado en globalEnv)


class Environment {

    // outer: entorno externo (null si es el entorno global)
    constructor(outer = null) {
        this._store = {};   // tabla nombre -> objeto
        this._outer = outer;
    }

    // Busca una variable por nombre.
    // Si no esta en este entorno, busca en el externo (cadena de scopes).
    // Retorna null si no existe en ningun nivel.
    get(name) {
        const value = this._store[name];
        if (value === undefined && this._outer !== null) {
            return this._outer.get(name);
        }
        return value !== undefined ? value : null;
    }

    // Define o redefine una variable en ESTE entorno (no en el externo).
    // Coherente con la semantica de let: cada declaracion crea una
    // variable nueva en el scope actual.
    set(name, value) {
        this._store[name] = value;
        return value;
    }
}

// Crea un entorno hijo que hereda del entorno dado.
// Se usa al entrar a la ejecucion de una funcion.
function newEnclosedEnvironment(outer) {
    return new Environment(outer);
}

module.exports = { Environment, newEnclosedEnvironment };
