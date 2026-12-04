from uuid import uuid4


def test_template_requires_at_least_one_exercise(client):
    response = client.post(
        "/library",
        json={
            "kind": "template",
            "name": "Ficha Vazia",
            "athlete": "Ana",
            "exercises": [],
        },
    )
    assert response.status_code == 422


def test_library_duplicate_identity_returns_409(client):
    payload = {
        "kind": "template",
        "name": "Push A",
        "athlete": "Ana",
        "groups": ["Peitoral"],
        "methodology": "PPL",
        "exercises": [
            {
                "name": "Supino reto com barra",
                "groups": ["Peitoral"],
                "series": [{"warmup": True, "dropCount": 0}, {"warmup": False, "dropCount": 2}],
            }
        ],
    }
    created = client.post("/library", json=payload)
    assert created.status_code == 201

    duplicate = client.post(
        "/library",
        json={**payload, "name": "  push   a ", "athlete": "ana"},
    )
    assert duplicate.status_code == 409


def test_method_created_at_is_preserved_on_update(client):
    created = client.post(
        "/library",
        json={"kind": "method", "name": "Cluster Set"},
    )
    assert created.status_code == 201
    entry = created.json()
    original_created_at = entry["createdAt"]
    assert original_created_at

    updated = client.put(
        f"/library/{entry['id']}",
        json={"kind": "method", "name": "Cluster Set", "archived": True},
    )
    assert updated.status_code == 200
    assert updated.json()["createdAt"] == original_created_at
    assert updated.json()["archived"] is True

    deleted = client.delete(f"/library/{entry['id']}")
    assert deleted.status_code == 204


def test_update_missing_or_wrong_kind_returns_404(client):
    created = client.post(
        "/library",
        json={"kind": "exercise", "name": "Supino declinado", "groups": ["Peitoral"]},
    )
    assert created.status_code == 201
    entry_id = created.json()["id"]

    wrong_kind = client.put(
        f"/library/{entry_id}",
        json={"kind": "group", "name": "Supino declinado"},
    )
    assert wrong_kind.status_code == 404

    missing = client.put(
        f"/library/{uuid4()}",
        json={"kind": "exercise", "name": "Crucifixo"},
    )
    assert missing.status_code == 404
