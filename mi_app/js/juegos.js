/**
 * juegos.js  -  Capa de acceso a la API (FastAPI + MongoDB)
 * ---------------------------------------------------------------
 * Cada función hace una petición HTTP a la API y devuelve los datos ya
 * convertidos a objetos JS. Si la API responde con error, lanzan una
 * excepción que debe atrapar quien las llame (ver script.js).
 *
 * Endpoints (ver mi_api/main.py):
 *   GET    /juegos        -> listarJuegos()
 *   POST   /juegos/       -> agregarJuego()
 *   PUT    /juegos/{id}   -> actualizarJuego()
 *   DELETE /juegos/{id}   -> eliminarJuego()
 */

// Usa el mismo host desde el que se abrió la página. Antes estaba fijo en 127.0.0.1,
// lo que impedía que la app funcionara desde otro dispositivo (celular, otra PC).
// Si la página se sirve por HTTPS, la API también debe estar en HTTPS
// (el navegador bloquea peticiones http:// desde una página https://).
const BASE_URL = `${window.location.protocol}//${window.location.hostname}:8000/juegos`;

/**
 * Obtiene todos los videojuegos.
 * @returns {Promise<Array<{id:string,titulo:string,genero:string,precio:number,plataforma:string,region:string,imagen:string}>>}
 */
export async function listarJuegos() {
  const respuesta = await fetch(BASE_URL);
  if (!respuesta.ok) throw new Error("Error al obtener los juegos");
  return await respuesta.json();
}

/**
 * Crea un videojuego nuevo.
 * @param {string} titulo
 * @param {string} genero
 * @param {number|string} precio - Se convierte a número con parseFloat.
 * @param {string} imagen - URL de la portada; si viene vacía se usa "img/logo.png".
 * @param {string} [plataforma="PC"]
 * @param {string} [region="GLOBAL"]
 * @returns {Promise<object>} El juego creado (incluye su id).
 */
export async function agregarJuego(titulo, genero, precio, imagen, plataforma = "PC", region = "GLOBAL") {
  const respuesta = await fetch(`${BASE_URL}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      titulo,
      genero,
      precio: parseFloat(precio),
      imagen: imagen || "img/logo.png",
      plataforma,
      region
    }),
  });
  if (!respuesta.ok) throw new Error("Error al guardar el juego");
  return await respuesta.json();
}

/**
 * Actualiza campos de un videojuego existente.
 * @param {string} id - ID de Mongo del juego.
 * @param {object} datos - Solo los campos a cambiar (titulo, precio, plataforma, region, imagen...).
 * @returns {Promise<object>} El juego ya actualizado.
 */
export async function actualizarJuego(id, datos) {
  const respuesta = await fetch(`${BASE_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  if (!respuesta.ok) throw new Error("Error al actualizar");
  return await respuesta.json();
}

/**
 * Elimina un videojuego.
 * @param {string} id - ID de Mongo del juego.
 * @returns {Promise<boolean>} true si se eliminó.
 */
export async function eliminarJuego(id) {
  const respuesta = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });
  if (!respuesta.ok) throw new Error("Error al eliminar");
  return true;
}