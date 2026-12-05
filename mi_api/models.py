from pydantic import BaseModel, Field
from typing import Optional

# Modelo para crear un juego (POST)
class JuegoCreate(BaseModel):
    titulo: str
    genero: str
    precio: float

# Modelo para actualizar datos (PUT)
class JuegoUpdate(BaseModel):
    titulo: Optional[str] = None
    genero: Optional[str] = None
    precio: Optional[float] = None

# Modelo de respuesta al frontend
class JuegoResponse(BaseModel):
    id: str = Field(alias="_id")
    titulo: str
    genero: str
    precio: float

    model_config = {
        "populate_by_name": True
    }