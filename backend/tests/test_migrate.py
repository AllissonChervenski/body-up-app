import os

from sqlalchemy import create_engine, inspect, text

from app.migrate import upgrade_workouts


def test_upgrade_workouts_adds_missing_columns_on_legacy_schema():
    engine = create_engine("sqlite://")
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE workouts (id INTEGER PRIMARY KEY, date VARCHAR(50), athlete VARCHAR(50), workoutName VARCHAR(100), totalSets INTEGER, totalLoad DECIMAL(10,2))"))
        conn.execute(text("CREATE TABLE exercise (id INTEGER PRIMARY KEY, workout_id INTEGER, name VARCHAR(100), totalExerciseLoad DECIMAL(10,2))"))
        conn.execute(text("CREATE TABLE sets (id INTEGER PRIMARY KEY, exercise_id INTEGER, label VARCHAR(100), rep INTEGER, load DECIMAL(10,2))"))
        conn.execute(text("INSERT INTO workouts (id, date, athlete, workoutName, totalSets, totalLoad) VALUES (1, '2025-01-01', 'Ana', 'Leg', 1, 100)"))
        conn.execute(text("INSERT INTO exercise (id, workout_id, name, totalExerciseLoad) VALUES (1, 1, 'Agachamento livre', 100)"))
        conn.execute(text("INSERT INTO sets (id, exercise_id, label, rep, load) VALUES (1, 1, 'Série 1', 10, 10)"))

    upgrade_workouts(engine)
    # Idempotente ao executar duas vezes
    upgrade_workouts(engine)

    inspector = inspect(engine)
    assert {"groups", "methodology"}.issubset({c["name"] for c in inspector.get_columns("workouts")})
    assert "groups" in {c["name"] for c in inspector.get_columns("exercise")}
    assert {"effort", "warmup", "drops"}.issubset({c["name"] for c in inspector.get_columns("sets")})

    with engine.connect() as conn:
        row = conn.execute(text("SELECT warmup, drops FROM sets WHERE id = 1")).one()
        assert row.warmup is None
        assert row.drops is None
    engine.dispose()


def test_upgrade_workouts_on_mysql_when_configured():
    mysql_url = os.getenv("TEST_MYSQL_URL")
    if not mysql_url:
        return

    engine = create_engine(mysql_url)
    with engine.begin() as conn:
        conn.execute(text("DROP TABLE IF EXISTS sets, exercise, workouts"))
        conn.execute(text("CREATE TABLE workouts (id INT AUTO_INCREMENT PRIMARY KEY, date VARCHAR(50), athlete VARCHAR(50), workoutName VARCHAR(100), totalSets INT, totalLoad FLOAT)"))
        conn.execute(text("CREATE TABLE exercise (id INT AUTO_INCREMENT PRIMARY KEY, workout_id INT, name VARCHAR(100), totalExerciseLoad FLOAT)"))
        conn.execute(text("CREATE TABLE sets (id INT AUTO_INCREMENT PRIMARY KEY, exercise_id INT, label VARCHAR(100), rep INT, `load` FLOAT)"))

    upgrade_workouts(engine)
    inspector = inspect(engine)
    workouts_cols = {c["name"]: c["type"] for c in inspector.get_columns("workouts")}
    assert getattr(workouts_cols["totalLoad"], "scale", None) == 3
    engine.dispose()
