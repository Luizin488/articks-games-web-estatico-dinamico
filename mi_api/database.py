import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from motor.motor_asyncio import AsyncIOMotorClient

# host.docker.internal permite acceder al MongoDB instalado en tu sistema
MONGO_URI = os.getenv("MONGO_URI", "mongodb://host.docker.internal:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "pwa_database")

class Database:
    client: AsyncIOMotorClient = None
    db = None

db_instance = Database()

@asynccontextmanager
async def lifespan(app: FastAPI):
    db_instance.client = AsyncIOMotorClient(MONGO_URI)
    db_instance.db = db_instance.client[DATABASE_NAME]
    print(f"-> Conectado exitosamente a MongoDB local ({DATABASE_NAME})")
    yield
    db_instance.client.close()
    print("-> Conexión a MongoDB cerrada.")

def get_database():
    return db_instance.db

def get_collection(collection_name: str):
    return db_instance.db[collection_name]