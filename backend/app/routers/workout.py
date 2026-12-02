from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session, selectinload
from .. import models, schemas
from ..database import get_db

router = APIRouter()


@router.get("/workouts", response_model=schemas.PaginatedWorkoutResponse)
def get_workouts(page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=100), db: Session = Depends(get_db)):
    workouts = db.scalars(select(models.Workout)
        .options(selectinload(models.Workout.exercises).selectinload(models.Exercise.sets))
        .order_by(models.Workout.id.desc()).offset((page - 1) * limit).limit(limit)).all()
    return {"data": workouts, "total": db.scalar(select(func.count(models.Workout.id))), "page": page, "limit": limit}


def apply_workout(record, workout):
    for field, value in workout.model_dump(exclude={"id", "exercises"}).items():
        setattr(record, field, value)

    record.exercises = [
        models.Exercise(name=exercise.name, groups=exercise.groups, totalExerciseLoad=exercise.totalExerciseLoad,
            sets=[models.Set(**item.model_dump(mode="json")) for item in exercise.sets])
        for exercise in workout.exercises
    ]


@router.post("/workouts", response_model=schemas.WorkoutSchema)
def create_workout(workout: schemas.WorkoutSchema, db: Session = Depends(get_db)):
    record = models.Workout()
    apply_workout(record, workout)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def find_workout(workout_id, db):
    record = db.get(models.Workout, workout_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Treino não encontrado")
    return record


@router.put("/workouts/{workout_id}", response_model=schemas.WorkoutSchema)
def update_workout(workout_id: int, workout: schemas.WorkoutSchema, db: Session = Depends(get_db)):
    record = find_workout(workout_id, db)
    apply_workout(record, workout)
    db.commit()
    db.refresh(record)
    return record


@router.delete("/workouts/{workout_id}")
def delete_workout(workout_id: int, db: Session = Depends(get_db)):
    db.delete(find_workout(workout_id, db))
    db.commit()
    return {"message": "Treino excluído com sucesso"}
