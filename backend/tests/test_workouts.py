from app import models


def sample_workout(**overrides):
    payload = {
        "date": "2026-12-01",
        "athlete": "Ana",
        "workoutName": "Push A",
        "totalSets": 2,
        "totalLoad": 790.0,
        "groups": ["Peitoral", "Tríceps"],
        "methodology": "PPL",
        "exercises": [
            {
                "name": "Supino reto com barra",
                "groups": ["Peitoral"],
                "totalExerciseLoad": 790.0,
                "sets": [
                    {
                        "label": "Aquecimento",
                        "rep": 12,
                        "load": 20.0,
                        "warmup": True,
                        "effort": None,
                        "drops": None,
                    },
                    {
                        "label": "Série 1",
                        "rep": 10,
                        "load": 50.0,
                        "warmup": False,
                        "effort": 8,
                        "drops": [
                            {"rep": 6, "load": 35.0},
                            {"rep": 4, "load": 20.0},
                        ],
                    },
                ],
            }
        ],
    }
    payload.update(overrides)
    return payload


def test_workout_crud_and_pagination(client):
    first = client.post("/workouts", json=sample_workout(workoutName="Push A"))
    assert first.status_code == 200
    first_id = first.json()["id"]

    second = client.post("/workouts", json=sample_workout(workoutName="Pull A"))
    assert second.status_code == 200
    second_id = second.json()["id"]

    page1 = client.get("/workouts?page=1&limit=1")
    assert page1.status_code == 200
    body = page1.json()
    assert body["total"] == 2
    assert len(body["data"]) == 1
    assert body["data"][0]["id"] == second_id

    updated = client.put(
        f"/workouts/{first_id}",
        json=sample_workout(workoutName="Push A Atualizado", totalSets=3),
    )
    assert updated.status_code == 200
    assert updated.json()["workoutName"] == "Push A Atualizado"
    assert updated.json()["exercises"][0]["sets"][1]["drops"][0]["load"] == 35.0

    deleted = client.delete(f"/workouts/{first_id}")
    assert deleted.status_code == 200

    missing = client.delete(f"/workouts/{first_id}")
    assert missing.status_code == 404


def test_legacy_sets_without_warmup_or_drops_still_serialize(client, db_session):
    workout = models.Workout(
        date="2025-01-10",
        athlete="Bruno",
        workoutName="Treino Antigo",
        totalSets=1,
        totalLoad=400,
        groups=None,
        methodology=None,
        exercises=[
            models.Exercise(
                name="Supino reto com barra",
                groups=None,
                totalExerciseLoad=400,
                sets=[
                    models.Set(
                        label="Série 1",
                        rep=10,
                        load=40,
                        effort=None,
                        warmup=None,
                        drops=None,
                    )
                ],
            )
        ],
    )
    db_session.add(workout)
    db_session.commit()

    response = client.get("/workouts?page=1&limit=10")
    assert response.status_code == 200
    legacy_set = response.json()["data"][0]["exercises"][0]["sets"][0]
    assert legacy_set["warmup"] is None
    assert legacy_set["drops"] is None
    assert legacy_set["load"] == 40.0


def test_workout_validation_rejects_invalid_effort(client):
    payload = sample_workout()
    payload["exercises"][0]["sets"][1]["effort"] = 11
    response = client.post("/workouts", json=payload)
    assert response.status_code == 422
