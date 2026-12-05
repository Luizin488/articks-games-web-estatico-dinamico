/**
 * app.js  -  Módulo PWA de Articks Games
 * ---------------------------------------------------------------
 * Concentra TODO lo relacionado con la PWA, para no repetirlo en otros archivos:
 *   1. Registro del Service Worker (antes estaba duplicado en app.js y script.js).
 *   2. Botón "Instalar app" (evento beforeinstallprompt).
 *   3. Notificaciones locales: permiso + mostrar + atajos para el CRUD.
 *
 * Se carga desde script.js con:
 *   import { notificar, pedirPermisoNotificaciones } from './app.js';
 * Por eso index.html solo necesita cargar script.js.
 */

const ICONO = '/pwa-icons/icon-192x192.png';

// ===================== 1. REGISTRO DEL SERVICE WORKER =====================
// Requiere HTTPS o localhost; en otras direcciones http:// el navegador lo bloquea.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/serviceworker.js')
      .then((registro) => console.log('Service Worker registrado. Scope:', registro.scope))
      .catch((error) => console.error('Error al registrar el Service Worker:', error));
  });
}

// ========================== 2. INSTALAR LA APP ===========================
// Chrome/Edge disparan 'beforeinstallprompt' cuando la PWA cumple los requisitos.
// Guardamos el evento y mostramos el icono #btnInstalar de la barra superior.
let eventoInstalacion = null;

window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault(); // evita el mini-aviso automático
  eventoInstalacion = evento;
  const boton = document.getElementById('btnInstalar');
  if (boton) boton.style.display = '';
});

document.getElementById('btnInstalar')?.addEventListener('click', async () => {
  if (!eventoInstalacion) return;
  eventoInstalacion.prompt();
  const { outcome } = await eventoInstalacion.userChoice;
  console.log('Resultado de la instalación:', outcome);
  eventoInstalacion = null;
  document.getElementById('btnInstalar').style.display = 'none';
});

window.addEventListener('appinstalled', () => {
  console.log('App instalada');
  const boton = document.getElementById('btnInstalar');
  if (boton) boton.style.display = 'none';
});

// ======================= 3. NOTIFICACIONES LOCALES ========================

/**
 * Pide permiso para mostrar notificaciones.
 * Debe llamarse desde una acción del usuario (clic / submit).
 * @returns {Promise<boolean>} true si el permiso está concedido.
 */
export async function pedirPermisoNotificaciones() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

/**
 * Muestra una notificación del sistema.
 * Usa el service worker (obligatorio en Android; `new Notification()` falla allí)
 * y, si no hay service worker, cae a la API clásica.
 * Si no hay permiso, no hace nada (los toasts de la página siguen funcionando).
 * @param {string} titulo - Título de la notificación.
 * @param {string} cuerpo - Texto del mensaje.
 * @param {string} tag    - Notificaciones con la misma tag se reemplazan entre sí.
 */
export async function mostrarNotificacion(titulo, cuerpo, tag = 'articks') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const opciones = { body: cuerpo, icon: ICONO, badge: ICONO, tag, vibrate: [100, 50, 100] };

  try {
    if ('serviceWorker' in navigator) {
      // 'ready' nunca resuelve si el SW no se pudo registrar: limitamos la espera a 2 s.
      const registro = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolver) => setTimeout(() => resolver(null), 2000))
      ]);
      if (registro) {
        await registro.showNotification(titulo, opciones);
        return;
      }
    }
    new Notification(titulo, opciones);
  } catch (error) {
    console.error('No se pudo mostrar la notificación:', error);
  }
}

/** Atajos para cada acción del CRUD de videojuegos. */
export const notificar = {
  agregado: (titulo) =>
    mostrarNotificacion('Videojuego agregado', `"${titulo}" se agregó a la tienda.`, 'juego-agregado'),
  actualizado: (titulo) =>
    mostrarNotificacion('Videojuego actualizado', `"${titulo}" se actualizó correctamente.`, 'juego-actualizado'),
  eliminado: (titulo) =>
    mostrarNotificacion('Videojuego eliminado', `"${titulo}" se eliminó de la base de datos.`, 'juego-eliminado'),
  error: (detalle) =>
    mostrarNotificacion('Ocurrió un error', detalle || 'Intenta de nuevo.', 'juego-error')
};

// ===================== Lógica adicional (original) =====================
document.getElementById('btn-saludo')?.addEventListener('click', () => {
  alert('¡La aplicación responde correctamente!');
});