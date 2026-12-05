# Articks Games - Web Estático y Dinámico

Tienda de videojuegos desarrollada como **PWA** (Progressive Web App). Incluye una versión estática y una versión dinámica con CRUD completo (agregar, actualizar y eliminar videojuegos) conectada a una API en **FastAPI** y a una base de datos **MongoDB**. La web se sirve mediante un contenedor **Apache** con Docker.

---

## ✨ Características

* Catálogo de videojuegos con buscador por título o plataforma.
* CRUD completo: agregar, actualizar y eliminar videojuegos.
* **Instalable** como aplicación en escritorio y móvil.
* **Notificaciones locales** al agregar, actualizar o eliminar un videojuego.
* **Funciona sin conexión**: la interfaz y el último catálogo cargado quedan guardados en caché.
* Avisos (toasts) dentro de la página para cada acción.

---

## 🧰 Tecnologías

| Capa | Tecnología |
|------|------------|
| Frontend | HTML, CSS y JavaScript (módulos ES) |
| PWA | Web App Manifest + Service Worker |
| Backend | FastAPI (Python) |
| Base de datos | MongoDB |
| Servidor web | Apache (contenedor Docker) |
| Orquestación | Docker Compose |

---

## 🚀 Requisitos Previos

* [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y en ejecución.
* Git.
* **MongoDB instalado y corriendo en tu máquina** (puerto `27017`). El `docker-compose.yml` no crea la base de datos: la API se conecta a la que ya tienes mediante `host.docker.internal`.

---

## 📦 Despliegue con Docker

### 1. Iniciar los contenedores

Ejecuta el siguiente comando en la raíz del proyecto para construir e iniciar los servicios en segundo plano:

```bash
docker compose up -d --build
```

Verifica que ambos servicios estén activos:

```bash
docker compose ps
```

Deben aparecer `fastapi_backend` y `web_pwa` en estado *running*.

### 2. Abrir la aplicación

| Servicio | URL |
|----------|-----|
| PWA (tienda) | http://localhost:8080 |
| API (FastAPI) | http://localhost:8000 |
| Documentación interactiva de la API | http://localhost:8000/docs |

> Usa siempre `localhost`. El Service Worker solo se registra en `localhost` o con HTTPS.

### 3. Comandos útiles

```bash
docker compose logs -f api_fastapi    # ver logs de la API
docker compose logs -f cliente_pwa    # ver logs del servidor web
docker compose restart api_fastapi    # reiniciar la API
docker compose down                   # detener y eliminar los contenedores
```

---

## 🗂️ Estructura del proyecto

```
articks-games-web-estatico-dinamico/
├── docker-compose.yml        # Define los servicios: API y servidor web
├── dfPwa                     # Dockerfile del servidor web (Apache)
├── mi_api/                   # Backend
│   ├── main.py               # Endpoints de la API (CRUD)
│   ├── models.py             # Modelos de datos
│   ├── database.py           # Conexión a MongoDB
│   ├── Dockerfile
│   └── requirements.txt
└── mi_app/                   # Frontend (se monta en /var/www/html)
    ├── index.html            # Versión dinámica (conectada a la API)
    ├── index-estatico.html   # Versión estática
    ├── styles.css
    ├── manifest.json         # Configuración de la PWA
    ├── serviceworker.js      # Caché y soporte sin conexión
    ├── pwa-icons/            # Iconos de la PWA (192, 256, 512 y maskable)
    ├── img/                  # Imágenes del sitio
    └── js/
        ├── app.js            # Service Worker, instalación y notificaciones
        ├── script.js         # Lógica de la interfaz (tarjetas, modales, buscador)
        ├── juegos.js         # Llamadas a la API
        └── juegos.json       # Datos de ejemplo del catálogo estático
```

---

## 🔌 API

Base: `http://localhost:8000`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/juegos` | Lista todos los videojuegos |
| GET | `/juegos/{id}` | Obtiene un videojuego |
| POST | `/juegos` | Crea un videojuego |
| PUT | `/juegos/{id}` | Actualiza un videojuego (solo los campos enviados) |
| DELETE | `/juegos/{id}` | Elimina un videojuego |

Ejemplo de cuerpo para crear un videojuego:

```json
{
  "titulo": "Fallout 4 Anniversary",
  "genero": "Acción",
  "precio": 175.57,
  "plataforma": "PC",
  "region": "GLOBAL",
  "imagen": "https://ejemplo.com/portada.jpg"
}
```

Solo `titulo` y `precio` son obligatorios; el resto tiene valores por defecto.

---

## 📲 Funciones PWA

### Instalar la aplicación

Cuando el navegador lo permite, aparece un icono de descarga en la barra superior de la página y un icono de instalación en la barra de direcciones. Al usarlo, la app se abre en su propia ventana, sin barra del navegador.

### Notificaciones

La primera vez que guardes o elimines un videojuego, el navegador pedirá permiso para mostrar notificaciones. También puedes activarlas con el icono de campana de la barra superior. Si bloqueaste el permiso, habilítalo desde la configuración del sitio en el navegador.

### Uso sin conexión

El Service Worker guarda la interfaz y el último catálogo cargado. Sin conexión puedes abrir la app y ver los videojuegos; agregar, actualizar o eliminar requiere conexión con la API.

### Limitaciones

* La instalación y el Service Worker solo funcionan en `localhost` o con **HTTPS**. Abrir la app desde otro dispositivo con `http://IP:8080` no permite instalarla.
* Si la página se sirve por HTTPS, la API también debe servirse por HTTPS.
* En iPhone, las notificaciones solo funcionan con la app agregada a la pantalla de inicio (iOS 16.4 o superior).

---

## 🛠️ Desarrollo

* `mi_app/` y `mi_api/` están montadas como volúmenes: los cambios en el código se reflejan sin reconstruir las imágenes. Recarga la página con `Ctrl + Shift + R`.
* **Al modificar archivos que guarda el Service Worker** (HTML, CSS, JS, iconos), sube el valor de `VERSION` en `mi_app/serviceworker.js` (por ejemplo, de `v4` a `v5`). Así los usuarios reciben la versión nueva.
* En DevTools → *Application* → *Service Workers* puedes marcar **Update on reload** mientras desarrollas.
* No nombres `icons` a la carpeta de iconos: Apache tiene un alias por defecto para `/icons/` y devolvería 404. Por eso la carpeta se llama `pwa-icons`.

---

## 🩺 Solución de problemas

| Problema | Posible causa y solución |
|----------|--------------------------|
| "No se pudo conectar con FastAPI" | Revisa `docker compose logs api_fastapi`. Comprueba que MongoDB esté corriendo y acepte conexiones desde Docker. |
| No aparece la opción de instalar | En DevTools → *Application* → *Manifest* revisa errores. Los iconos deben existir en `pwa-icons/` con los nombres del manifest. |
| No llegan notificaciones | Verifica que el permiso no esté bloqueado en el candado de la barra de direcciones. |
| Se ve una versión antigua | Caché del Service Worker: en DevTools usa *Unregister* y *Clear site data*, y recarga con `Ctrl + Shift + R`. |
| Los iconos dan 404 | La carpeta debe llamarse `pwa-icons` (no `icons`) y estar dentro de `mi_app/`. |

---

## 📄 Licencia

Consulta el archivo [LICENSE](LICENSE).

**Autor:** Luis Gutiérrez