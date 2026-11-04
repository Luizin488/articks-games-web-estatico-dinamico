javascript
// ==========================================
// VARIABLES
// ==========================================

let juegos = [];


// ==========================================
// CARGAR INFORMACIÓN DEL JSON
// ==========================================

async function cargarJuegos() {

    try {

        const respuesta = await fetch("js/juegos.json");

        if (!respuesta.ok) {
            throw new Error("No se pudo encontrar el archivo JSON");
        }

        juegos = await respuesta.json();

        console.log("Juegos obtenidos del JSON:");
        console.log(juegos);

        mostrarJuegos(juegos);

    } catch (error) {

        console.error("Error al cargar el JSON:", error);

        document.getElementById("juegos").innerHTML = `
            <p class="error">
                No se pudo cargar la información de los juegos.
            </p>
        `;

    }

}


// ==========================================
// MOSTRAR JUEGOS
// ==========================================

function mostrarJuegos(lista) {

    const contenedor = document.getElementById("juegos");

    contenedor.innerHTML = "";

    if (lista.length === 0) {

        contenedor.innerHTML = `
            <p>No se encontraron juegos.</p>
        `;

        return;
    }


    lista.forEach(juego => {

        const tarjeta = document.createElement("div");

        tarjeta.classList.add("juego-card");


        tarjeta.innerHTML = `

            <h2>${juego.nombre}</h2>

            <p>
                <strong>Precio:</strong>
                $${juego.precio} MXN
            </p>

            <p>
                <strong>Plataforma:</strong>
                ${juego.plataforma}
            </p>

            <p>
                <strong>Género:</strong>
                ${juego.genero}
            </p>

            <p>
                ${juego.descripcion}
            </p>

            <button onclick="seleccionarJuego(${juego.id})">
                Ver información
            </button>

        `;


        contenedor.appendChild(tarjeta);

    });

}


// ==========================================
// BUSCADOR
// ==========================================

function buscarJuego() {

    const texto = document
        .getElementById("searchInput")
        .value
        .toLowerCase()
        .trim();


    if (texto === "") {

        mostrarJuegos(juegos);

        return;

    }


    const resultados = juegos.filter(juego => {

        return (

            juego.nombre.toLowerCase().includes(texto) ||

            juego.genero.toLowerCase().includes(texto) ||

            juego.plataforma.toLowerCase().includes(texto)

        );

    });


    mostrarJuegos(resultados);

}


// ==========================================
// BUSCAR AL PRESIONAR ENTER
// ==========================================

document
    .getElementById("searchInput")
    .addEventListener("keydown", function(event) {

        if (event.key === "Enter") {

            buscarJuego();

        }

    });


// ==========================================
// SELECCIONAR JUEGO
// ==========================================

function seleccionarJuego(id) {

    const juego = juegos.find(juego => juego.id === id);


    if (!juego) {

        console.error("Juego no encontrado");

        return;

    }


    alert(

        `🎮 ${juego.nombre}\n\n` +

        `💰 Precio: $${juego.precio} MXN\n` +

        `🎮 Plataforma: ${juego.plataforma}\n` +

        `🏷️ Género: ${juego.genero}\n\n` +

        `${juego.descripcion}`

    );

}


// ==========================================
// LOGIN
// ==========================================

function validarFormulario() {

    const usuario =
        document.querySelector(
            '#formLogin input[name="usuario"]'
        ).value;

    const password =
        document.querySelector(
            '#formLogin input[name="password"]'
        ).value;


    if (usuario === "" || password === "") {

        alert("Completa todos los campos.");

        return false;

    }


    alert("Inicio de sesión correcto.");

    return false;

}


// ==========================================
// RECUPERAR CONTRASEÑA
// ==========================================

function mostrarRecuperar() {

    document.getElementById("formLogin").style.display = "none";

    document.getElementById("formRecuperar").style.display = "block";

}


function volverLogin() {

    document.getElementById("formRecuperar").style.display = "none";

    document.getElementById("formLogin").style.display = "block";

}


function recuperarPassword() {

    const correo =
        document.getElementById("correoRecuperacion").value;


    if (correo === "") {

        alert("Ingresa tu correo.");

        return;

    }


    alert(
        "Se ha enviado un enlace de recuperación a " + correo
    );

}


// ==========================================
// CARRUSEL
// ==========================================

let posicionCarrusel = 0;


function moverCarrusel(direccion) {

    const carrusel =
        document.getElementById("carrusel");


    posicionCarrusel += direccion;


    const desplazamiento =
        posicionCarrusel * 300;


    carrusel.style.transform =
        `translateX(-${desplazamiento}px)`;

}


// ==========================================
// BOTÓN SUBIR
// ==========================================

const btnArriba =
    document.getElementById("btnArriba");


window.addEventListener("scroll", function() {

    if (window.scrollY > 300) {

        btnArriba.style.display = "block";

    } else {

        btnArriba.style.display = "none";

    }

});


btnArriba.addEventListener("click", function() {

    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

});


// ==========================================
// CARGAR JSON AL INICIAR
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    cargarJuegos();

});