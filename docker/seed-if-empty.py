"""Carga los datos de demostración de la API solo si la base todavía no tiene personal registrado.

El seed del equipo backend borra y vuelve a crear los datos, pero la tabla de auditoría es inmutable:
en una base ya usada falla. Por eso, en Docker, solo se ejecuta sobre una base vacía.
Con SEED=false no se carga nada.
"""
import asyncio
import os
import subprocess
import sys

import asyncpg


async def staff_count() -> int:
    url = os.environ["ADMIN_DATABASE_URL"].replace("postgresql+asyncpg://", "postgresql://")
    conn = await asyncpg.connect(url)
    try:
        return await conn.fetchval("SELECT count(*) FROM admin.admin_users")
    finally:
        await conn.close()


if os.environ.get("SEED", "auto").lower() == "false":
    print("Seed omitido: SEED=false.")
    sys.exit(0)
if asyncio.run(staff_count()) > 0:
    print("Seed omitido: la base ya tiene datos.")
    sys.exit(0)
print("Base vacía: cargando datos de demostración.")
sys.exit(subprocess.call([sys.executable, "-m", "scripts.seed"]))
