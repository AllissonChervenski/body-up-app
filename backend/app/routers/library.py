from datetime import datetime, timezone
from hashlib import sha256
import json
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import LibraryEntry
from ..schemas import LibraryEntrySchema

router = APIRouter()


@router.get("/library")
def list_library(db: Session = Depends(get_db)):
    return [{"id": entry.id, **entry.payload} for entry in db.scalars(select(LibraryEntry)).all()]


def store(entry, data, db):
    if data.kind == "template" and not data.exercises:
        raise HTTPException(422, "Adicione pelo menos um exercício à ficha")
    def normalize(value):
        return " ".join(value.lower().split())

    identity = [normalize(data.athlete), normalize(data.name)] if data.kind == "template" else [normalize(data.name)]
    entry.identity = sha256(json.dumps(identity, ensure_ascii=False).encode()).hexdigest()
    payload = data.model_dump()
    if data.kind == "method":
        payload["createdAt"] = (entry.payload or {}).get("createdAt") if entry.payload is not None else datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    entry.payload = payload
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "Já existe um cadastro com esse nome") from error
    return {"id": entry.id, **entry.payload}


@router.post("/library", status_code=201)
def create_entry(data: LibraryEntrySchema, db: Session = Depends(get_db)):
    entry = LibraryEntry(id=str(uuid4()), kind=data.kind)
    db.add(entry)
    return store(entry, data, db)


@router.put("/library/{entry_id}")
def update_entry(entry_id: UUID, data: LibraryEntrySchema, db: Session = Depends(get_db)):
    entry = db.get(LibraryEntry, str(entry_id))
    if entry is None or entry.kind != data.kind:
        raise HTTPException(404, "Cadastro não encontrado")
    return store(entry, data, db)


@router.delete("/library/{entry_id}", status_code=204)
def delete_entry(entry_id: UUID, db: Session = Depends(get_db)):
    entry = db.get(LibraryEntry, str(entry_id))
    if entry is not None:
        db.delete(entry)
        db.commit()
    return Response(status_code=204)
