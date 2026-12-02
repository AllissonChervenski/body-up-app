from sqlalchemy import inspect, text


def upgrade_workouts(engine):
    additions = {
        "workouts": {"groups": "JSON", "methodology": "VARCHAR(100)"},
        "exercise": {"groups": "JSON"},
        "sets": {"effort": "INTEGER", "warmup": "BOOLEAN", "drops": "JSON"},
    }
    decimals = {
        "workouts": ("totalLoad", "DECIMAL(18,3)"),
        "exercise": ("totalExerciseLoad", "DECIMAL(18,3)"),
        "sets": ("load", "DECIMAL(12,3)"),
    }

    with engine.begin() as connection:
        inspector = inspect(connection)
        for table, fields in additions.items():
            existing = {column["name"]: column["type"] for column in inspector.get_columns(table)}
            for column, data_type in fields.items():
                if column not in existing:
                    connection.execute(text(f"ALTER TABLE `{table}` ADD COLUMN `{column}` {data_type} NULL"))

            column, data_type = decimals[table]
            if engine.dialect.name in {"mysql", "mariadb"} and getattr(existing[column], "scale", None) != 3:
                connection.execute(text(f"ALTER TABLE `{table}` MODIFY COLUMN `{column}` {data_type} NULL"))
