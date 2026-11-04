const BASE_URL = "http://127.0.0.1:8000/juegos";

// SELECT / TRAER TODOS
export async function listarJuegos() {
  const respuesta = await fetch(BASE_URL);
  if (!respuesta.ok) throw new Error("Error al obtener los juegos");
  return await respuesta.json();
}

// AÑADIR
export async function agregarJuego(titulo, genero, precio) {
  const respuesta = await fetch(`${BASE_URL}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ titulo, genero, precio: parseFloat(precio) }),
  });
  if (!respuesta.ok) throw new Error("Error al guardar el juego");
  return await respuesta.json();
}

// ACTUALIZAR
export async function actualizarJuego(id, datos) {
  const respuesta = await fetch(`${BASE_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  if (!respuesta.ok) throw new Error("Error al actualizar");
  return await respuesta.json();
}

// BORRAR
export async function eliminarJuego(id) {
  const respuesta = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });
  if (!respuesta.ok) throw new Error("Error al eliminar");
  return true;
}