from sqlalchemy import Boolean, Column, ForeignKey, Integer, JSON, Numeric, String, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base


class Workout(Base):
    __tablename__ = "workouts"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(String(50))
    athlete = Column(String(50))
    workoutName = Column(String(100))
    totalSets = Column(Integer)
    totalLoad = Column(Numeric(18, 3))
    groups = Column(JSON, nullable=True)
    methodology = Column(String(100), nullable=True)
    exercises = relationship("Exercise", back_populates="workouts", cascade="all, delete-orphan", order_by="Exercise.id")


class Exercise(Base):
    __tablename__ = "exercise"

    id = Column(Integer, primary_key=True, index=True)
    workout_id = Column(Integer, ForeignKey("workouts.id", ondelete="CASCADE"))
    name = Column(String(100))
    groups = Column(JSON, nullable=True)
    totalExerciseLoad = Column(Numeric(18, 3))
    workouts = relationship("Workout", back_populates="exercises")
    sets = relationship("Set", back_populates="exercises", cascade="all, delete-orphan", order_by="Set.id")


class Set(Base):
    __tablename__ = "sets"

    id = Column(Integer, primary_key=True, index=True)
    exercise_id = Column(Integer, ForeignKey("exercise.id", ondelete="CASCADE"))
    label = Column(String(100))
    rep = Column(Integer)
    load = Column(Numeric(12, 3))
    effort = Column(Integer, nullable=True)
    warmup = Column(Boolean, nullable=True)
    drops = Column(JSON, nullable=True)
    exercises = relationship("Exercise", back_populates="sets")


class LibraryEntry(Base):
    __tablename__ = "library_entries"
    __table_args__ = (UniqueConstraint("kind", "identity"),)

    id = Column(String(36), primary_key=True)
    kind = Column(String(20), nullable=False)
    identity = Column(String(64), nullable=False)
    payload = Column(JSON, nullable=False)
