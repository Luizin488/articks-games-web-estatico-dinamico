/**
 * serviceworker.js  -  Articks Games
 * ---------------------------------------------------------------
 * Responsabilidades:
 *  1. Precachear el "app shell" (HTML, CSS, JS, logo) para abrir sin conexión.
 *  2. Elegir una estrategia de caché según el tipo de petición:
 *       - API FastAPI (puerto 8000) -> red primero, caché como respaldo
 *       - Navegación (páginas)      -> red primero, index.html como respaldo
 *       - Estáticos (css/js/img)    -> responde de caché y actualiza en segundo plano
 *  3. Enfocar/abrir la app al tocar una notificación.
 *
 * Las notificaciones se MUESTRAN desde js/app.js (registration.showNotification);
 * este archivo solo atiende el clic sobre ellas.
 *
 * IMPORTANTE: cada vez que cambies archivos de la lista APP_SHELL,
 * sube VERSION (v2 -> v3...) para que los usuarios reciban la versión nueva.
 */

// ----------------------------- Configuración -----------------------------

const VERSION = 'v4';
const CACHE_ESTATICO = `articks-estatico-${VERSION}`;
const CACHE_API = `articks-api-${VERSION}`;

// Puerto donde corre FastAPI (docker-compose: "8000:8000")
const PUERTO_API = '8000';

// Archivos del app shell. Rutas absolutas porque la app se sirve desde la raíz (puerto 8080).
const APP_SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/manifest.json',
  '/js/app.js',
  '/js/script.js',
  '/js/juegos.js',
  '/img/logo.png',
  '/img/gladiator.png',
  '/pwa-icons/icon-192x192.png',
  '/pwa-icons/icon-256x256.png',
  '/pwa-icons/icon-512x512.png'
];

// ------------------------------- Instalación -------------------------------
// Se ejecuta cuando el navegador detecta un service worker nuevo.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_ESTATICO).then((cache) =>
      // add() individual: si un archivo no existe, los demás se guardan igual
      // (cache.addAll() falla por completo si UNO solo da error).
      Promise.all(
        APP_SHELL.map((ruta) =>
          cache.add(ruta).catch(() =>
            console.warn('[SW] No se pudo cachear:', ruta)
          )
        )
      )
    )
  );
  self.skipWaiting(); // activa el SW nuevo sin esperar a cerrar pestañas
});

// ------------------------------- Activación -------------------------------
// Borra cachés de versiones anteriores (incluida "articks-games-cache-v1").
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(
        nombres
          .filter((n) => n !== CACHE_ESTATICO && n !== CACHE_API)
          .map((n) => caches.delete(n))
      )
    )
  );
  self.clients.claim(); // toma control de las pestañas ya abiertas
});

// ---------------------------------- Fetch ----------------------------------
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // POST / PUT / DELETE (agregar, actualizar, eliminar) nunca se interceptan.
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!url.protocol.startsWith('http')) return; // ignora chrome-extension://, etc.

  // 1) API FastAPI: datos frescos si hay red; lista guardada si no la hay.
  if (url.port === PUERTO_API) {
    event.respondWith(redPrimero(request, CACHE_API));
    return;
  }

  // 2) Navegación entre páginas HTML.
  if (request.mode === 'navigate') {
    event.respondWith(
      redPrimero(request, CACHE_ESTATICO).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // 3) Archivos estáticos (css, js, imágenes, Font Awesome...).
  event.respondWith(cacheYActualizar(event, CACHE_ESTATICO));
});

/** Intenta la red; si falla, usa la caché. Solo guarda respuestas correctas. */
async function redPrimero(request, nombreCache) {
  const cache = await caches.open(nombreCache);
  try {
    const respuesta = await fetch(request);
    if (respuesta && respuesta.ok) cache.put(request, respuesta.clone());
    return respuesta;
  } catch (error) {
    const guardada = await cache.match(request);
    if (guardada) return guardada;
    throw error;
  }
}

/** Responde al instante desde caché y refresca la copia en segundo plano. */
async function cacheYActualizar(event, nombreCache) {
  const cache = await caches.open(nombreCache);
  const guardada = await cache.match(event.request);

  const desdeRed = fetch(event.request)
    .then((respuesta) => {
      // 'opaque' = recursos de otros dominios (CDN de Font Awesome, imágenes externas)
      if (respuesta && (respuesta.ok || respuesta.type === 'opaque')) {
        cache.put(event.request, respuesta.clone());
      }
      return respuesta;
    })
    .catch(() => undefined);

  if (guardada) {
    event.waitUntil(desdeRed); // mantiene vivo el SW mientras actualiza
    return guardada;
  }
  return (await desdeRed) || Response.error();
}

// ----------------------------- Notificaciones -----------------------------
// Al tocar una notificación: enfoca la app si está abierta; si no, la abre.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((ventanas) => {
        for (const ventana of ventanas) {
          if ('focus' in ventana) return ventana.focus();
        }
        return self.clients.openWindow('/index.html');
      })
  );
});