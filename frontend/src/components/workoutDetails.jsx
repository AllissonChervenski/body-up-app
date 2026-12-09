import { Edit3, Trash2 } from 'lucide-react';
import { formatLoad } from '../data/workoutFormat';
import { ExerciseCard } from './exerciseCard';

export function WorkoutDetails({ workout, isDeleting, onEdit, onDelete, onExport, onInsights }) {
  return (
    <div className="workout-details">
      <div className="detail-heading">
        <div>
          <h3>Exercícios</h3>
          <p>Volume total <strong>{formatLoad(workout.totalLoad)}</strong></p>
        </div>
        <div className="detail-actions">
          {onInsights && <button type="button" className="button button-secondary" onClick={onInsights}>Ver insights do treino</button>}
          <button type="button" className="button button-secondary" onClick={onExport} disabled={!onExport || isDeleting}>Salvar como ficha</button>
          <button type="button" className="button button-secondary" onClick={onEdit} disabled={isDeleting}>
            <Edit3 size={16} aria-hidden="true" /> Editar
          </button>
          <button type="button" className="button button-danger" onClick={onDelete} disabled={isDeleting}>
            <Trash2 size={16} aria-hidden="true" /> {isDeleting ? 'Excluindo…' : 'Excluir'}
          </button>
        </div>
      </div>
      {workout.exercises.length === 0 ? <p>Nenhum exercício registrado.</p> : (
        <div className="exercise-details">
          {workout.exercises.map((exercise, index) => (
            <ExerciseCard key={index} exercise={exercise} />
          ))}
        </div>
      )}
    </div>
  );
}
