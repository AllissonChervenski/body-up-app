from typing import Annotated, Literal
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_serializer

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Load = Annotated[Decimal, Field(max_digits=12, decimal_places=3)]
Effort = Annotated[int, Field(ge=0, le=10)]


class RecordSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class DropSchema(RecordSchema):
    rep: int
    load: Load

    @field_serializer("load")
    def numeric_load(self, value):
        return float(value)


class SetSchema(DropSchema):
    label: str
    effort: Effort | None = None
    warmup: bool | None = None
    drops: list[DropSchema] | None = None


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


class PlannedSeries(BaseModel):
    warmup: bool = False
    dropCount: int = Field(default=0, ge=0)


class PlannedExercise(BaseModel):
    name: Name
    groups: list[Name] = Field(default_factory=list)
    sets: int | None = Field(default=None, ge=1)
    series: list[PlannedSeries] | None = None


class LibraryEntrySchema(BaseModel):
    kind: Literal["template", "exercise", "group", "method"]
    name: Name
    athlete: str = Field(default="", max_length=50)
    groups: list[Name] = Field(default_factory=list)
    equipment: str = Field(default="", max_length=100)
    methodology: Name | None = None
    exercises: list[PlannedExercise] = Field(default_factory=list)
    archived: bool = False
