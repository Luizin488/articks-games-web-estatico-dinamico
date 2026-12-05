"""
main.py  -  API de videojuegos (FastAPI + MongoDB)
---------------------------------------------------------------
CRUD de la colección "juegos". Lo consume la PWA desde mi_app/js/juegos.js.

Rutas:
    GET    /juegos            Lista todos los juegos
    GET    /juegos/{id}       Obtiene un juego
    POST   /juegos            Crea un juego
    PUT    /juegos/{id}       Actualiza campos de un juego
    DELETE /juegos/{id}       Elimina un juego

Documentación interactiva automática: http://localhost:8000/docs
"""
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from bson import ObjectId
from database import lifespan, get_collection  # conexión a Mongo (database.py)

app = FastAPI(title="API Juegos PWA", version="1.0.0", lifespan=lifespan)

# CORS: permite que la PWA (puerto 8080) llame a la API (puerto 8000).
# En producción conviene cambiar "*" por el dominio real de la PWA.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ----------------------------- MODELOS (Pydantic) -----------------------------
class JuegoBase(BaseModel):
    """Datos necesarios para crear un juego. Solo titulo y precio son obligatorios."""
    titulo: str
    genero: Optional[str] = "Acción"
    precio: float
    plataforma: Optional[str] = "PC"
    region: Optional[str] = "GLOBAL"
    imagen: Optional[str] = "img/logo.png"


class JuegoUpdate(BaseModel):
    """Datos para actualizar: todos opcionales; solo se modifican los que se envíen."""
    titulo: Optional[str] = None
    genero: Optional[str] = None
    precio: Optional[float] = None
    plataforma: Optional[str] = None
    region: Optional[str] = None
    imagen: Optional[str] = None


class JuegoResponse(JuegoBase):
    """Lo que devuelve la API: los datos del juego más su id."""
    id: str


def serializar_juego(doc) -> dict:
    """Convierte un documento de Mongo en un dict listo para JSON.

    Mongo guarda el id como ObjectId (no serializable), así que se pasa a str
    y se rellenan valores por defecto si al documento le falta algún campo.
    """
    return {
        "id": str(doc["_id"]),
        "titulo": doc.get("titulo", ""),
        "genero": doc.get("genero", "Acción"),
        "precio": float(doc.get("precio", 0.0)),
        "plataforma": doc.get("plataforma", "PC"),
        "region": doc.get("region", "GLOBAL"),
        "imagen": doc.get("imagen", "img/logo.png")
    }


# ------------------------------- ENDPOINTS -------------------------------

# 1. LISTAR TODOS
@app.get("/juegos", response_model=List[JuegoResponse])
async def obtener_juegos():
    """Devuelve todos los juegos de la colección."""
    collection = get_collection("juegos")
    juegos = []
    cursor = collection.find({})
    async for doc in cursor:
        juegos.append(serializar_juego(doc))
    return juegos


# 2. SELECCIONAR UNO
@app.get("/juegos/{juego_id}", response_model=JuegoResponse)
async def obtener_juego(juego_id: str):
    """Devuelve un juego por id. 400 si el id es inválido, 404 si no existe."""
    if not ObjectId.is_valid(juego_id):
        raise HTTPException(status_code=400, detail="ID inválido")
    collection = get_collection("juegos")
    doc = await collection.find_one({"_id": ObjectId(juego_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Juego no encontrado")
    return serializar_juego(doc)


# 3. AGREGAR
# Se registran dos decoradores (con y sin "/" final) porque juegos.js
# hace POST a "/juegos/" y así se evita la redirección 307.
@app.post("/juegos", response_model=JuegoResponse, status_code=status.HTTP_201_CREATED)
@app.post("/juegos/", response_model=JuegoResponse, status_code=status.HTTP_201_CREATED)
async def agregar_juego(juego: JuegoBase):
    """Inserta un juego nuevo y devuelve el documento creado (con su id)."""
    collection = get_collection("juegos")
    nuevo = juego.model_dump()
    resultado = await collection.insert_one(nuevo)
    doc_creado = await collection.find_one({"_id": resultado.inserted_id})
    return serializar_juego(doc_creado)


# 4. ACTUALIZAR (PUT)
@app.put("/juegos/{juego_id}", response_model=JuegoResponse)
async def actualizar_juego(juego_id: str, datos: JuegoUpdate):
    """Actualiza solo los campos enviados (los None se ignoran).

    400: id inválido o sin datos | 404: el juego no existe.
    """
    if not ObjectId.is_valid(juego_id):
        raise HTTPException(status_code=400, detail="ID inválido")
    datos_dict = {k: v for k, v in datos.model_dump().items() if v is not None}
    if not datos_dict:
        raise HTTPException(status_code=400, detail="Sin datos a actualizar")
    collection = get_collection("juegos")
    resultado = await collection.update_one({"_id": ObjectId(juego_id)}, {"$set": datos_dict})
    if resultado.matched_count == 0:
        raise HTTPException(status_code=404, detail="Juego no encontrado")
    doc_actualizado = await collection.find_one({"_id": ObjectId(juego_id)})
    return serializar_juego(doc_actualizado)


# 5. ELIMINAR (DELETE)
@app.delete("/juegos/{juego_id}", status_code=status.HTTP_200_OK)
async def eliminar_juego(juego_id: str):
    """Elimina un juego por id. 400 si el id es inválido, 404 si no existe."""
    if not ObjectId.is_valid(juego_id):
        raise HTTPException(status_code=400, detail="ID inválido")
    collection = get_collection("juegos")
    resultado = await collection.delete_one({"_id": ObjectId(juego_id)})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Juego no encontrado")
    return {"mensaje": f"Juego {juego_id} eliminado exitosamente"}