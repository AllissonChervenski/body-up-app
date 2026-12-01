from typing import Annotated, Literal
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_serializer

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Load = Annotated[Decimal, Field(max_digits=12, decimal_places=3)]
Effort = Annotated[int, Field(ge=0, le=10)]


class RecordSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class SetSchema(RecordSchema):
    label: str
    rep: int
    load: Load
    effort: Effort | None = None

    @field_serializer("load")
    def numeric_load(self, value):
        return float(value)


class ExerciseSchema(RecordSchema):
    name: str
    groups: list[Name] | None = None
    totalExerciseLoad: float
    sets: list[SetSchema] = Field(default_factory=list)


class WorkoutSchema(RecordSchema):
    id: int | None = None
    date: str
    athlete: str
    workoutName: str
    totalSets: int
    totalLoad: float
    groups: list[Name] | None = None
    methodology: Name | None = None
    exercises: list[ExerciseSchema] = Field(default_factory=list)


class PaginatedWorkoutResponse(BaseModel):
    data: list[WorkoutSchema]
    total: int
    page: int
    limit: int


class PlannedExercise(BaseModel):
    name: Name
    groups: list[Name] = Field(default_factory=list)
    sets: int | None = Field(default=None, ge=1, le=100)


class LibraryEntrySchema(BaseModel):
    kind: Literal["template", "exercise", "group", "method"]
    name: Name
    athlete: str = Field(default="", max_length=50)
    groups: list[Name] = Field(default_factory=list)
    equipment: str = Field(default="", max_length=100)
    methodology: Name | None = None
    exercises: list[PlannedExercise] = Field(default_factory=list)
    archived: bool = False
