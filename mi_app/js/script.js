/**
 * script.js  -  Lógica principal de la interfaz de Articks Games
 * ---------------------------------------------------------------
 * Contenido:
 *   0. Importaciones y variables globales
 *   1. Toasts (avisos dentro de la página)
 *   2. Cargar juegos desde la API
 *   3. Renderizar tarjetas
 *   4. Modal de crear / editar
 *   5. Guardado (POST / PUT) con bandera anti-duplicados
 *   6. Modal de confirmación y eliminación (DELETE)
 *   7. Buscador
 *   8. Eventos al cargar el DOM
 *
 * Cada acción (agregar, actualizar, eliminar) muestra un toast en la página
 * Y una notificación local del sistema (si el usuario dio permiso).
 */

// ===================== 0. IMPORTACIONES Y VARIABLES =====================
import { listarJuegos, agregarJuego, actualizarJuego, eliminarJuego } from './juegos.js';
import { notificar, pedirPermisoNotificaciones } from './app.js';

/** Copia local de los juegos recibidos de la API (la usa el buscador). */
let listaGlobalJuegos = [];

/** Bandera: evita enviar el formulario dos veces con varios clics. */
let estaProcesandoGuardado = false;

/** ID y título del juego pendiente de eliminar (se llenan al abrir el modal de confirmación). */
let idJuegoParaEliminar = null;
let tituloJuegoParaEliminar = '';

// ============================ 1. TOASTS ============================
/**
 * Muestra un aviso temporal dentro de la página.
 * @param {string} mensaje
 * @param {'exito'|'error'|'advertencia'} tipo - Define color e icono.
 */
function mostrarToast(mensaje, tipo = 'exito') {
    const contenedor = document.getElementById('toastContainer');
    if (!contenedor) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${tipo}`;

    let icono = 'fa-check-circle';
    if (tipo === 'error') icono = 'fa-times-circle';
    if (tipo === 'advertencia') icono = 'fa-exclamation-circle';

    toast.innerHTML = `<i class="fas ${icono}"></i> <span>${mensaje}</span>`;
    contenedor.appendChild(toast);

    // A los 3.5 s se anima la salida y 0.3 s después se elimina del DOM
    setTimeout(() => {
        toast.classList.add('ocultar');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// ================== 2. CARGAR JUEGOS DESDE FASTAPI ==================
/** Pide los juegos a la API (MongoDB) y los dibuja. Muestra un mensaje si falla. */
async function cargarJuegos() {
    const contenedor = document.getElementById('juegos');
    if (!contenedor) return;

    try {
        listaGlobalJuegos = await listarJuegos();
        renderizarJuegos(listaGlobalJuegos);
    } catch (error) {
        console.error('Error al conectar con la API:', error);
        contenedor.innerHTML = '<p style="color: white; font-weight: bold; text-align: center; width: 100%;">No se pudo conectar con FastAPI en el puerto 8000.</p>';
        mostrarToast('Error de comunicación con el backend en el puerto 8000', 'error');
    }
}

// ===================== 3. RENDERIZAR TARJETAS =====================
/**
 * Dibuja una tarjeta por cada juego y conecta sus botones.
 * @param {Array<object>} juegos - Lista de juegos (la de la API o la filtrada por el buscador).
 */
function renderizarJuegos(juegos) {
    const contenedor = document.getElementById('juegos');
    if (!contenedor) return;
    contenedor.innerHTML = '';

    if (!juegos || juegos.length === 0) {
        contenedor.innerHTML = '<p style="color: white; font-weight: bold; text-align: center; width: 100%;">No hay videojuegos guardados en MongoDB.</p>';
        return;
    }

    juegos.forEach(juego => {
        const tarjeta = document.createElement('article');
        tarjeta.className = 'card-juego';

        // Valores por defecto por si el documento de Mongo no trae algún campo
        const imagenUrl = juego.imagen || 'img/logo.png';
        const plataforma = juego.plataforma || 'PC';
        const region = juego.region || 'GLOBAL';

        tarjeta.innerHTML = `
            <div>
                <div class="card-media">
                    <img src="${imagenUrl}" alt="${juego.titulo}" onerror="this.src='https://via.placeholder.com/300x400?text=Sin+Portada'">
                </div>
                <div class="card-info">
                    <h3 class="card-titulo">${juego.titulo}</h3>
                    <div class="card-plataforma">${plataforma}</div>
                    <div class="card-region">${region}</div>
                    <div class="card-precio">${Number(juego.precio).toFixed(2)} MXN</div>
                </div>
            </div>
            <div class="card-botones">
                <button class="btn-card-actualizar" data-id="${juego.id}">
                    <i class="fas fa-edit"></i> Actualizar
                </button>
                <button class="btn-card-eliminar" data-id="${juego.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        // Botón Actualizar: abre el modal con los datos del juego
        tarjeta.querySelector('.btn-card-actualizar').addEventListener('click', () => {
            abrirModalEditar(juego);
        });

        // Botón Eliminar: abre el modal de confirmación
        tarjeta.querySelector('.btn-card-eliminar').addEventListener('click', () => {
            solicitarConfirmacionEliminar(juego.id, juego.titulo);
        });

        contenedor.appendChild(tarjeta);
    });
}

// ============== 4. CONTROL DEL MODAL (CREAR VS EDITAR) ==============
// El mismo modal sirve para crear y editar: si #editJuegoId tiene valor, es edición.
const modalJuego = document.getElementById('modalJuego');
const formJuego = document.getElementById('formJuego');
const modalTitulo = document.getElementById('modalTitulo');
const editJuegoId = document.getElementById('editJuegoId');
const btnGuardarModal = document.getElementById('btnGuardarModal');

/** Abre el modal vacío para registrar un juego nuevo. */
function abrirModalCrear() {
    formJuego.reset();
    editJuegoId.value = '';
    modalTitulo.textContent = 'Registrar Videojuego';
    document.getElementById('inputPlataforma').value = 'PC';
    document.getElementById('inputRegion').value = 'GLOBAL';
    modalJuego.style.display = 'flex';
}

/**
 * Abre el modal con los datos de un juego existente.
 * @param {object} juego
 */
function abrirModalEditar(juego) {
    editJuegoId.value = juego.id;
    modalTitulo.textContent = 'Actualizar Videojuego';
    document.getElementById('inputTitulo').value = juego.titulo;
    document.getElementById('inputPlataforma').value = juego.plataforma || 'PC';
    document.getElementById('inputRegion').value = juego.region || 'GLOBAL';
    document.getElementById('inputPrecio').value = juego.precio;
    document.getElementById('inputImagen').value = juego.imagen || '';
    modalJuego.style.display = 'flex';
}

/** Cierra el modal de crear/editar. */
function cerrarModal() {
    modalJuego.style.display = 'none';
}

// ======== 5. GUARDADO CON BANDERA DE PROCESO (POST / PUT) ========
if (formJuego) {
    formJuego.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Comprobación de bandera: evita peticiones simultáneas por múltiples clics
        if (estaProcesandoGuardado) {
            mostrarToast('Ya se está procesando la solicitud, espera un momento...', 'advertencia');
            return;
        }

        // Pide permiso de notificaciones (solo pregunta la primera vez; no bloquea el guardado)
        pedirPermisoNotificaciones();

        // Activamos la bandera y bloqueamos el botón
        estaProcesandoGuardado = true;
        btnGuardarModal.disabled = true;
        const textoOriginalBoton = btnGuardarModal.textContent;
        btnGuardarModal.textContent = 'Guardando...';

        const id = editJuegoId.value;
        const titulo = document.getElementById('inputTitulo').value.trim();
        const plataforma = document.getElementById('inputPlataforma').value.trim() || 'PC';
        const region = document.getElementById('inputRegion').value.trim() || 'GLOBAL';
        const precio = parseFloat(document.getElementById('inputPrecio').value);
        const imagen = document.getElementById('inputImagen').value.trim();

        try {
            if (id) {
                // Modo Actualizar (PUT)
                await actualizarJuego(id, { titulo, plataforma, region, precio, imagen });
                mostrarToast(`"${titulo}" actualizado exitosamente en MongoDB`, 'exito');
                notificar.actualizado(titulo);
            } else {
                // Modo Crear (POST)
                await agregarJuego(titulo, "Acción", precio, imagen, plataforma, region);
                mostrarToast(`"${titulo}" agregado exitosamente a la tienda`, 'exito');
                notificar.agregado(titulo);
            }
            cerrarModal();
            await cargarJuegos();
        } catch (error) {
            mostrarToast('Error al procesar la operación en la base de datos', 'error');
            notificar.error(`No se pudo ${id ? 'actualizar' : 'agregar'} "${titulo}".`);
            console.error(error);
        } finally {
            // Liberación de bandera: siempre se desbloquea al terminar la petición
            estaProcesandoGuardado = false;
            btnGuardarModal.disabled = false;
            btnGuardarModal.textContent = textoOriginalBoton;
        }
    });
}

// ========== 6. MODAL DE CONFIRMACIÓN Y ELIMINACIÓN (DELETE) ==========
const modalConfirmarEliminar = document.getElementById('modalConfirmarEliminar');
const textoConfirmarEliminar = document.getElementById('textoConfirmarEliminar');
const btnConfirmarBorrar = document.getElementById('btnConfirmarBorrar');
const btnCancelarBorrar = document.getElementById('btnCancelarBorrar');

/**
 * Abre el modal que pide confirmar el borrado.
 * @param {string} id - ID del juego.
 * @param {string} titulo - Se muestra en el mensaje y en la notificación.
 */
function solicitarConfirmacionEliminar(id, titulo) {
    idJuegoParaEliminar = id;
    tituloJuegoParaEliminar = titulo;
    textoConfirmarEliminar.textContent = `¿Estás seguro de que deseas eliminar permanentemente "${titulo}" de la base de datos?`;
    modalConfirmarEliminar.style.display = 'flex';
}

if (btnCancelarBorrar) {
    btnCancelarBorrar.addEventListener('click', () => {
        idJuegoParaEliminar = null;
        tituloJuegoParaEliminar = '';
        modalConfirmarEliminar.style.display = 'none';
    });
}

if (btnConfirmarBorrar) {
    btnConfirmarBorrar.addEventListener('click', async () => {
        if (!idJuegoParaEliminar) return;

        // Pide permiso de notificaciones (solo pregunta la primera vez)
        pedirPermisoNotificaciones();

        // Guardamos el título en una variable local porque el bloque finally lo limpia
        const titulo = tituloJuegoParaEliminar;

        btnConfirmarBorrar.disabled = true;
        btnConfirmarBorrar.textContent = 'Eliminando...';

        try {
            await eliminarJuego(idJuegoParaEliminar);
            modalConfirmarEliminar.style.display = 'none';
            mostrarToast('Videojuego eliminado con éxito de MongoDB', 'exito');
            notificar.eliminado(titulo);
            await cargarJuegos();
        } catch (err) {
            mostrarToast('Error al intentar eliminar el videojuego', 'error');
            notificar.error(`No se pudo eliminar "${titulo}".`);
            console.error(err);
        } finally {
            btnConfirmarBorrar.disabled = false;
            btnConfirmarBorrar.textContent = 'Sí, Eliminar';
            idJuegoParaEliminar = null;
            tituloJuegoParaEliminar = '';
        }
    });
}

// ============================ 7. BUSCADOR ============================
/** Filtra la lista local por título o plataforma y vuelve a dibujar las tarjetas. */
function filtrar() {
    const input = document.getElementById('searchInput');
    if (!input) return;
    const txt = input.value.toLowerCase().trim();
    const filtrados = listaGlobalJuegos.filter(j =>
        j.titulo.toLowerCase().includes(txt) ||
        (j.plataforma && j.plataforma.toLowerCase().includes(txt))
    );
    renderizarJuegos(filtrados);
}

// ================== 8. EVENTOS AL CARGAR EL DOM ==================
document.addEventListener('DOMContentLoaded', () => {
    // Abrir / cerrar modal de crear
    document.getElementById('btnAbrirModalJuego')?.addEventListener('click', abrirModalCrear);
    document.getElementById('btnNuevoJuego')?.addEventListener('click', abrirModalCrear);
    document.getElementById('btnCerrarModal')?.addEventListener('click', cerrarModal);

    // Buscador
    document.getElementById('btnBuscar')?.addEventListener('click', filtrar);
    document.getElementById('searchInput')?.addEventListener('keyup', filtrar);

    // Icono de campana: activar notificaciones manualmente
    document.getElementById('btnNotificaciones')?.addEventListener('click', async () => {
        if (!('Notification' in window)) {
            mostrarToast('Este navegador no soporta notificaciones', 'advertencia');
            return;
        }
        if (Notification.permission === 'denied') {
            mostrarToast('Las notificaciones están bloqueadas. Actívalas en la configuración del sitio.', 'advertencia');
            return;
        }
        const concedido = await pedirPermisoNotificaciones();
        mostrarToast(
            concedido ? 'Notificaciones activadas' : 'No se activaron las notificaciones',
            concedido ? 'exito' : 'advertencia'
        );
    });

    cargarJuegos();
});

// El registro del Service Worker ahora vive en app.js (antes estaba duplicado aquí).