import { Fragment } from 'react';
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
          <Fragment key={index}><tr>
            <th scope="row">{set.label || index + 1}{set.warmup && ' · Aquecimento'}{Boolean(set.drops?.length) && ' · Dropset'}</th>
            <td>{set.rep}</td>
            <td>{formatLoad(set.load)}</td>
          </tr>
          {(set.drops ?? []).map((drop, i) => <tr key={i}><th scope="row">Queda {i + 1}</th><td>{drop.rep}</td><td>{formatLoad(drop.load)}</td></tr>)}
          </Fragment>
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
