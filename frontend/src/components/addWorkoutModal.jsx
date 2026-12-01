import { useEffect, useRef, useState } from 'react';
import { App as AndroidApp } from '@capacitor/app';
import { Check, ChevronDown, Copy, Dumbbell, Minus, Plus, Trash2, X } from 'lucide-react';
import { countReps, formatDateForDisplay, formatDateForInput, formatNumber, todayForInput } from '../data/workoutFormat';
import { isAndroid } from '../data/workoutStore';

function createForm(workout, athlete) {
  if (workout) {
    return {
      date: formatDateForInput(workout.date),
      athlete: workout.athlete,
      workoutName: workout.workoutName,
      exercises: workout.exercises.map((exercise, index) => ({
        key: `exercise-${index}`,
        name: exercise.name,
        sets: exercise.sets.map((set, index) => ({
          key: `set-${index}`,
          label: set.label,
          rep: String(set.rep ?? ''),
          load: String(set.load ?? ''),
          minimumReps: Math.min(0, Number(set.rep) || 0),
        })),
      })),
    };
  }

  return {
    date: todayForInput(),
    athlete: athlete ?? '',
    workoutName: '',
    exercises: [{
      key: 'exercise-0',
      name: '',
      sets: [{ key: 'set-0', label: '1', rep: '', load: '' }],
    }],
  };
}

function serializeWorkout(form) {
  const exercises = form.exercises.map(exercise => {
    const sets = exercise.sets.map(set => ({
      label: set.label,
      rep: Number(set.rep),
      load: Number(set.load),
    }));
    return {
      name: exercise.name.trim(),
      sets,
      totalExerciseLoad: sets.reduce((total, set) => total + set.rep * set.load, 0),
    };
  });
  return {
    date: formatDateForDisplay(form.date || todayForInput()),
    athlete: form.athlete.trim(),
    workoutName: form.workoutName.trim(),
    exercises,
    totalSets: exercises.reduce((total, exercise) => total + exercise.sets.length, 0),
    totalLoad: exercises.reduce((total, exercise) => total + exercise.totalExerciseLoad, 0),
  };
}

function seriesFocus(exerciseKey, setKey) {
  const usesTouch = isAndroid || window.matchMedia('(pointer: coarse)').matches;
  return `${exerciseKey}-${setKey}-${usesTouch ? 'increment' : 'rep'}`;
}

export function AddWorkoutModal({
  onClose, onSave, onDraftChange, initialData, initialDraft, initialStorageError, athlete,
}) {
  const dialogRef = useRef(null);
  const sequence = useRef(0);
  const [form, setForm] = useState(() => createForm(initialData ?? initialDraft, athlete));
  const [isDirty, setIsDirty] = useState(Boolean(initialDraft));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [storageError, setStorageError] = useState(initialStorageError);
  const requestedFocus = useRef('');
  const totalSets = form.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
  const totalReps = form.exercises.reduce((total, exercise) => total + countReps(exercise.sets), 0);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    const target = isAndroid || window.matchMedia('(pointer: coarse)').matches
      ? '#workout-editor-title' : '#workout-name';
    dialog.querySelector(target).focus({ preventScroll: true });
    const backListener = isAndroid && AndroidApp.addListener('backButton', () => {
      dialog.querySelector('.dialog-close')?.click();
    });
    return () => {
      dialog.close();
      if (backListener) backListener.then(listener => listener.remove());
    };
  }, []);

  useEffect(() => {
    if (!requestedFocus.current) return;
    document.getElementById(requestedFocus.current)?.focus();
    requestedFocus.current = '';
  }, [form]);

  function updateForm(updated) {
    setForm(updated);
    setIsDirty(true);
    if (!initialData) onDraftChange(updated).then(saved => setStorageError(!saved));
  }

  function changeField(name, value) {
    updateForm({ ...form, [name]: value });
  }

  function changeExercise(key, transform) {
    changeField('exercises', form.exercises.map(exercise => exercise.key === key ? transform(exercise) : exercise));
  }

  function addExercise() {
    const key = `added-${++sequence.current}`;
    changeField('exercises', [
      ...form.exercises,
      { key, name: '', sets: [{ key: 'set-0', label: '1', rep: '', load: '' }] },
    ]);
    requestedFocus.current = `${key}-name`;
  }

  function removeExercise(key, index) {
    const exercises = form.exercises.filter(exercise => exercise.key !== key);
    changeField('exercises', exercises);
    const nextExercise = exercises[index] ?? exercises[index - 1];
    requestedFocus.current = nextExercise ? `${nextExercise.key}-name` : 'add-exercise';
  }

  function addSet(exercise, previousSet) {
    const key = `added-${++sequence.current}`;
    const label = String(1 + Math.max(0, ...exercise.sets.map(set => Number(set.label) || 0)));
    const set = {
      key, label, rep: previousSet?.rep ?? '', load: previousSet?.load ?? '', minimumReps: previousSet?.minimumReps ?? 0,
    };
    changeExercise(exercise.key, current => ({ ...current, sets: [...current.sets, set] }));
    requestedFocus.current = seriesFocus(exercise.key, key);
  }

  function removeSet(exercise, index) {
    const sets = exercise.sets.filter((_, setIndex) => setIndex !== index);
    changeExercise(exercise.key, current => ({
      ...current,
      sets: sets.map((set, setIndex) => ({ ...set, label: String(setIndex + 1) })),
    }));
    const nextSet = sets[index] ?? sets[index - 1];
    requestedFocus.current = nextSet ? seriesFocus(exercise.key, nextSet.key) : `${exercise.key}-add-set`;
  }

  function changeSet(exercise, key, field, value) {
    changeExercise(exercise.key, current => ({
      ...current,
      sets: current.sets.map(set => set.key === key ? { ...set, [field]: value } : set),
    }));
  }

  function stepReps(exercise, set, change) {
    const current = Number(set.rep) || 0;
    const minimum = set.minimumReps ?? 0;
    if (current + change >= minimum) changeSet(exercise, set.key, 'rep', String(current + change));
  }

  function close() {
    if (isSaving) return;
    if (initialData && isDirty && !window.confirm('Descartar as alterações deste treino?')) return;
    onClose();
  }

  async function discardDraft() {
    if (!window.confirm('Descartar este rascunho de treino?')) return;
    if (await onDraftChange(null)) onClose();
    else setStorageError(true);
  }

  async function submit(event) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setSaveError('');
    try {
      await onSave(serializeWorkout(form));
    } catch {
      setSaveError('Não foi possível salvar o treino. Seus dados continuam no formulário. Tente novamente.');
      setIsSaving(false);
    }
  }

  const workoutNameField = (
    <label className="field field-workout">
      <span>Nome do treino</span>
      <input id="workout-name" required maxLength={100} pattern={'.*\\S.*'} value={form.workoutName}
        placeholder="Ex. Peito e tríceps" onChange={event => changeField('workoutName', event.target.value)} />
    </label>
  );

  const metadata = (
    <fieldset disabled={isSaving}>
      <legend className="sr-only">Identificação do treino</legend>
      <div className="session-fields">
        {!isAndroid && workoutNameField}
        <label className="field">
          <span>Atleta</span>
          <input required={!isAndroid} maxLength={50} pattern={isAndroid ? undefined : '.*\\S.*'} autoComplete="name" value={form.athlete}
            placeholder="Seu nome" onChange={event => changeField('athlete', event.target.value)} />
        </label>
        <label className="field">
          <span>Data</span>
          <input required={!isAndroid} type="date" value={form.date} onChange={event => changeField('date', event.target.value)} />
        </label>
      </div>
    </fieldset>
  );

  return (
    <dialog
      className="workout-dialog"
      ref={dialogRef}
      aria-labelledby="workout-editor-title"
      onCancel={event => {
        event.preventDefault();
        close();
      }}
    >
      <form className="workout-form" onSubmit={submit}>
        <header className="dialog-header">
          <div className="dialog-title">
            <Dumbbell size={23} aria-hidden="true" />
            <h2 id="workout-editor-title" tabIndex={-1}>{initialData ? 'Editar treino' : 'Registrar treino'}</h2>
          </div>
          <button className="icon-button dialog-close" type="button" onClick={close} disabled={isSaving} aria-label="Fechar registro">
            <X size={24} aria-hidden="true" />
          </button>
        </header>
        <div className="dialog-content">
          {isAndroid ? <fieldset disabled={isSaving}>{workoutNameField}</fieldset> : metadata}

          <fieldset className="editor-exercises" disabled={isSaving}>
            <legend>Exercícios e séries</legend>
            {form.exercises.map((exercise, exerciseIndex) => {
              const lastSet = exercise.sets.at(-1);
              const canRemoveExercise = Boolean(initialData) || form.exercises.length > 1;

              return (
                <fieldset key={exercise.key} className="editor-exercise">
                  <legend className="sr-only">Exercício {exerciseIndex + 1}</legend>
                  <div className="exercise-name">
                    <label className="field">
                      <span>Nome do exercício</span>
                      <input id={`${exercise.key}-name`} required maxLength={100} pattern={'.*\\S.*'} value={exercise.name}
                        placeholder="Ex. Supino reto"
                        onChange={event => changeExercise(exercise.key, current => ({ ...current, name: event.target.value }))} />
                    </label>
                    {canRemoveExercise && (
                      <button type="button" className="icon-button button-danger"
                        aria-label={`Remover exercício ${exerciseIndex + 1}`} onClick={() => removeExercise(exercise.key, exerciseIndex)}>
                        <Trash2 size={19} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {exercise.sets.length > 0 && (
                    <div className="set-grid set-columns" aria-hidden="true">
                      <span>Série</span>
                      <span>Repetições</span>
                      <span>Carga (kg)</span>
                    </div>
                  )}
                  {exercise.sets.map((set, index) => (
                    <div className="set-grid set-row" key={set.key}>
                      <span className="set-index" aria-hidden="true">{set.label}</span>
                      <div className="rep-stepper" role="group" aria-label={`Série ${set.label}`}>
                        <button className="rep-step" type="button" aria-label={`Diminuir repetições da série ${set.label}`}
                          aria-disabled={(Number(set.rep) || 0) <= (set.minimumReps ?? 0)}
                          onClick={() => stepReps(exercise, set, -1)}>
                          <Minus size={20} aria-hidden="true" />
                        </button>
                        <input id={`${exercise.key}-${set.key}-rep`} aria-label={`Repetições da série ${set.label}`}
                          type="number" min={set.minimumReps ?? 0} step="1" inputMode="numeric" required value={set.rep}
                          onChange={event => changeSet(exercise, set.key, 'rep', event.target.value)} />
                        <button id={`${exercise.key}-${set.key}-increment`} className="rep-step rep-increment" type="button"
                          aria-label={`Aumentar repetições da série ${set.label}`} onClick={() => stepReps(exercise, set, 1)}>
                          <Plus size={20} aria-hidden="true" />
                        </button>
                      </div>
                      <input aria-label={`Carga em kg da série ${set.label}`} type="number" step="1" inputMode="numeric"
                        placeholder="0" value={set.load}
                        onChange={event => changeSet(exercise, set.key, 'load', event.target.value)}
                      />
                      {(initialData || exercise.sets.length > 1) && (
                        <button type="button" className="icon-button button-danger" aria-label={`Remover série ${set.label}`}
                          onClick={() => removeSet(exercise, index)}>
                          <X size={19} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="set-actions">
                    <button id={`${exercise.key}-add-set`} className="button button-secondary" type="button" onClick={() => addSet(exercise)}>
                      <Plus size={17} aria-hidden="true" /> Adicionar série
                    </button>
                    {lastSet && lastSet.rep !== '' && (
                      <button className="button button-secondary" type="button" onClick={() => addSet(exercise, lastSet)}>
                        <Copy size={16} aria-hidden="true" /> Repetir série
                      </button>
                    )}
                  </div>
                </fieldset>
              );
            })}
            <button id="add-exercise" className="button button-add-exercise" type="button" onClick={addExercise}>
              <Plus size={20} aria-hidden="true" /> Adicionar exercício
            </button>
          </fieldset>

          {isAndroid && (
            <details className="workout-metadata">
              <summary className="metadata-toggle">Dados do treino <ChevronDown size={18} aria-hidden="true" /></summary>
              {metadata}
            </details>
          )}
          {!initialData && isDirty && (
            <button type="button" className="button button-danger discard-button" disabled={isSaving} onClick={discardDraft}>
              <Trash2 size={16} aria-hidden="true" /> Descartar rascunho
            </button>
          )}
        </div>
        <footer className="dialog-footer">
          {storageError && <p className="form-error" role="status">Não foi possível guardar o rascunho neste dispositivo.</p>}
          {saveError && <p className="form-error" role="alert">{saveError}</p>}
          <div className="dialog-footer-actions">
            <span className="series-total" aria-live="polite">
              <strong>{formatNumber(totalReps)} {totalReps === 1 ? 'rep' : 'reps'}</strong>
              <span>{formatNumber(totalSets)} {totalSets === 1 ? 'série' : 'séries'}</span>
            </span>
            <button type="submit" className="button button-primary" aria-disabled={isSaving}>
              <Check size={20} aria-hidden="true" /> {isSaving ? 'Salvando…' : 'Salvar treino'}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
