import { formatLoad } from '../data/workoutFormat';

export function ExerciseCard({ exercise, caption = exercise.name, showVolume = true }) {
  return (
    <table className="exercise-table">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Série</th>
          <th scope="col">Repetições</th>
          <th scope="col">Carga</th>
        </tr>
      </thead>
      <tbody>
        {exercise.sets.map((set, index) => (
          <tr key={index}>
            <th scope="row">{set.label || index + 1}</th>
            <td>{set.rep}</td>
            <td>{formatLoad(set.load)}</td>
          </tr>
        ))}
        {exercise.sets.length === 0 && (
          <tr><td colSpan={3}>Nenhuma série registrada.</td></tr>
        )}
      </tbody>
      {showVolume && exercise.sets.length > 0 && (
        <tfoot>
          <tr><th colSpan={2} scope="row">Volume</th><td>{formatLoad(exercise.totalExerciseLoad)}</td></tr>
        </tfoot>
      )}
    </table>
  );
}
