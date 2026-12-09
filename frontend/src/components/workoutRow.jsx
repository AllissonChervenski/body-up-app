import { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { countReps, formatDateForDisplay, formatDateForInput, formatNumber } from '../data/workoutFormat';
import { WorkoutDetails } from './workoutDetails';

export function WorkoutRow({ workout, isOpen, isDeleting, onToggle, onEdit, onDelete, onExport, onInsights }) {
  const detailsId = useId();
  const totalReps = workout.exercises.reduce((total, exercise) => total + countReps(exercise.sets), 0);

  return (
    <article className="workout">
      <button
        type="button"
        className="history-grid workout-toggle"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={detailsId}
      >
        <span className="workout-title">
          <strong>{workout.workoutName}</strong>
          {workout.athlete && <span>{workout.athlete}</span>}
        </span>
        <time className="workout-date" dateTime={formatDateForInput(workout.date)}>
          {formatDateForDisplay(workout.date)}
        </time>
        <span className="workout-count">
          {formatNumber(workout.totalSets)} <span className="stat-unit">{workout.totalSets === 1 ? 'série' : 'séries'}</span>
        </span>
        <span className="workout-count">
          {formatNumber(totalReps)} <span className="stat-unit">{totalReps === 1 ? 'rep' : 'reps'}</span>
        </span>
        <span className="row-arrow"><ChevronDown size={19} aria-hidden="true" /></span>
      </button>
      <div id={detailsId} hidden={!isOpen}>
        {isOpen && <WorkoutDetails workout={workout} isDeleting={isDeleting} onEdit={onEdit} onDelete={onDelete} onExport={onExport} onInsights={onInsights} />}
      </div>
    </article>
  );
}
