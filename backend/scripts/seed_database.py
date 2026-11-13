"""Siembra idempotente del catálogo y metadatos científicos en Supabase.

Uso desde ``backend/``::

    python scripts/seed_database.py
"""

from __future__ import annotations

import sys
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.supabase import get_service_client
from app.services.ingest import validate
from app.services.sound_catalog import CATEGORIES, SEED_SOUNDS
from app.sonification.engine import MAPPING


def stable_id(namespace: str, value: str) -> str:
    return str(uuid5(NAMESPACE_URL, f"earth-jukebox:{namespace}:{value}"))


def seed_categories(client) -> dict[str, str]:
    rows = [category.model_dump() for category in CATEGORIES]
    client.table("sound_categories").upsert(rows, on_conflict="slug").execute()
    result = client.table("sound_categories").select("id,slug").execute()
    return {row["slug"]: row["id"] for row in result.data or []}


def seed_sources(client) -> dict[str, str]:
    source_names = sorted({sound.source for sound in SEED_SOUNDS if sound.source})
    rows = [
        {
            "id": stable_id("sound-source", name),
            "name": name,
            "source_type": "external-audio-catalog",
        }
        for name in source_names
    ]
    if rows:
        client.table("sound_sources").upsert(rows, on_conflict="id").execute()
    return {row["name"]: row["id"] for row in rows}


def seed_sounds(client, category_ids: dict[str, str], source_ids: dict[str, str]) -> int:
    rows = []
    for sound in SEED_SOUNDS:
        row = sound.model_dump()
        category_slug = row.pop("category")
        row["category_id"] = category_ids[category_slug]
        row["source_id"] = source_ids.get(sound.source) if sound.source else None

        valid, message = validate(row)
        if not valid:
            raise ValueError(f"Registro inválido ({sound.name}): {message}")
        rows.append(row)

    client.table("natural_sounds").upsert(rows, on_conflict="id").execute()
    return len(rows)


def seed_scientific_catalog(client) -> tuple[int, int]:
    dataset_id = stable_id("dataset", "nasa-power-daily-point")
    client.table("scientific_datasets").upsert(
        {
            "id": dataset_id,
            "name": "NASA POWER Daily Point",
            "provider": "NASA Langley Research Center",
            "url": "https://power.larc.nasa.gov/",
            "description": "Datos meteorológicos diarios por coordenada para sonificación.",
            "license": "NASA open data",
        },
        on_conflict="id",
    ).execute()

    metadata = {
        "T2M": ("°C", "Temperatura del aire a 2 metros"),
        "PRECTOTCORR": ("mm/día", "Precipitación total corregida"),
        "WS10M": ("m/s", "Velocidad del viento a 10 metros"),
    }
    variable_rows = [
        {
            "id": stable_id("dataset-variable", name),
            "dataset_id": dataset_id,
            "name": name,
            "unit": unit,
            "description": description,
        }
        for name, (unit, description) in metadata.items()
    ]
    client.table("dataset_variables").upsert(variable_rows, on_conflict="id").execute()
    variable_ids = {row["name"]: row["id"] for row in variable_rows}

    rule_rows = [
        {
            "id": stable_id("sonification-rule", rule.variable),
            "name": f"Mapeo de {rule.variable}",
            "variable_id": variable_ids[rule.variable],
            "musical_parameter": rule.musical_parameter,
            "rule_description": rule.description,
        }
        for rule in MAPPING
    ]
    client.table("sonification_rules").upsert(rule_rows, on_conflict="id").execute()
    return len(variable_rows), len(rule_rows)


def main() -> None:
    client = get_service_client()
    if client is None:
        raise SystemExit("Supabase no está configurado")

    category_ids = seed_categories(client)
    source_ids = seed_sources(client)
    sound_count = seed_sounds(client, category_ids, source_ids)
    variable_count, rule_count = seed_scientific_catalog(client)

    print("Siembra completada")
    print(f"- Categorías: {len(category_ids)}")
    print(f"- Fuentes: {len(source_ids)}")
    print(f"- Sonidos: {sound_count}")
    print(f"- Variables científicas: {variable_count}")
    print(f"- Reglas de sonificación: {rule_count}")


if __name__ == "__main__":
    main()
