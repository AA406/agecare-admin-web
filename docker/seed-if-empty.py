"""Carga los datos de demostración de la API solo si la base todavía no tiene personal registrado.

El seed del equipo backend borra y vuelve a crear los datos, pero la tabla de auditoría es inmutable:
en una base ya usada falla. Por eso, en Docker, solo se ejecuta sobre una base vacía.
Con SEED=false no se carga nada.

La migración de juegos (0008_games) instala su catálogo inicial solo en las organizaciones que ya
existen al migrar. En una base nueva la organización la crea el seed después, así que aquí se
registra ese mismo catálogo (inactivo, como en la migración) para las organizaciones que no lo tienen.
"""
import asyncio
import importlib.util
import os
import subprocess
import sys

import asyncpg

URL = os.environ["ADMIN_DATABASE_URL"].replace("postgresql+asyncpg://", "postgresql://")
GAMES_MIGRATION = "/srv/app/alembic/versions/0008_games.py"


async def staff_count() -> int:
    conn = await asyncpg.connect(URL)
    try:
        return await conn.fetchval("SELECT count(*) FROM admin.admin_users")
    finally:
        await conn.close()


async def install_games_catalog() -> None:
    if not os.path.exists(GAMES_MIGRATION):
        return
    spec = importlib.util.spec_from_file_location("games_migration", GAMES_MIGRATION)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    conn = await asyncpg.connect(URL)
    try:
        tenants = await conn.fetch(
            "SELECT t.id FROM admin.tenants t WHERE NOT EXISTS "
            "(SELECT 1 FROM admin.games_apps g WHERE g.tenant_id = t.id)"
        )
        for tenant in tenants:
            await conn.executemany(
                "INSERT INTO admin.games_apps (tenant_id, slug, title, description, category, target_url) "
                "VALUES ($1, $2, $3, $4, $5, $6)",
                [(tenant["id"], g["slug"], g["title"], g["description"], g["category"], g["target_url"])
                 for g in module.INITIAL_GAMES],
            )
        if tenants:
            print(f"Catálogo de juegos registrado: {len(module.INITIAL_GAMES)} por organización.")
    finally:
        await conn.close()


if os.environ.get("SEED", "auto").lower() == "false":
    print("Seed omitido: SEED=false.")
    sys.exit(0)
if asyncio.run(staff_count()) > 0:
    print("Seed omitido: la base ya tiene datos.")
    sys.exit(0)
print("Base vacía: cargando datos de demostración.")
code = subprocess.call([sys.executable, "-m", "scripts.seed"])
if code == 0:
    asyncio.run(install_games_catalog())
sys.exit(code)
