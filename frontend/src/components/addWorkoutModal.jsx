import { useEffect, useRef, useState } from 'react';
import { App as AndroidApp } from '@capacitor/app';
import { Check, ChevronDown, Copy, Dumbbell, Minus, Plus, Trash2, X } from 'lucide-react';
import { countReps, importSeries, formatDateForDisplay, formatDateForInput, formatNumber, todayForInput } from '../data/workoutFormat';
import { getWidgetStatus, goalKey, isAndroid, requestNotificationPermission, setLockScreenEnabled } from '../data/workoutStore';
import { exerciseSeriesIndex, lastExerciseSession, lastMatchingSession, liveProgression, nameKey, roundLoad, sameName, setVolume } from '../data/trainingStats';
import { exerciseOptions, matchesSearch, searchKey } from '../data/catalog';
import { SearchableName } from './searchableName';
import { ExerciseCard } from './exerciseCard';
import { ExerciseCreation, GroupFields, SelectField, TemplatePicker } from './trainingLibrary';
import { AdjustmentGuide, RestSuggestion, RestTimer, SeriesComparison } from './sessionInsights';

function createForm(workout, athlete) {
  if (workout) {
    return {
      date: formatDateForInput(workout.date),
      athlete: workout.athlete,
      workoutName: workout.workoutName,
      groups: workout.groups ?? [],
      methodology: workout.methodology ?? null,
      timer: workout.timer ?? null,
      fromTemplate: workout.fromTemplate ?? false,
      exercises: workout.exercises.map((exercise, index) => ({
        key: `exercise-${index}`,
        name: exercise.name,
        groups: exercise.groups ?? [],
        sets: exercise.sets.map((set, index) => ({
          key: `set-${index}`,
          label: set.label,
          rep: String(set.rep ?? ''),
          load: String(set.load ?? ''),
          warmup: Boolean(set.warmup),
          drops: (set.drops ?? []).map((drop, i) => ({ key: `drop-${i}`, rep: String(drop.rep ?? ''), load: String(drop.load ?? '') })),
          effort: set.effort ?? null,
          completed: set.completed ?? false,
          minimumReps: Math.min(0, Number(set.rep) || 0),
        })),
      })),
    };
  }

  return {
    date: todayForInput(),
    athlete: athlete ?? '',
    workoutName: '',
    groups: [],
    methodology: null,
    timer: null,
    fromTemplate: false,
    exercises: [{
      key: 'exercise-0',
      name: '',
      sets: [{ key: 'set-0', label: '1', rep: '', load: '' }],
    }],
  };
}

function serializeWorkout(form, catalog, editing) {
  const exercises = form.exercises.filter(exercise => exercise.name.trim()).map(exercise => {
    const sets = exercise.sets.filter(set => set.rep !== '').map(set => ({
      label: set.label,
      rep: Number(set.rep),
      load: roundLoad(Number(set.load)),
      effort: set.effort ?? null,
      warmup: Boolean(set.warmup),
      drops: (set.drops ?? []).map(drop => ({ rep: Number(drop.rep), load: roundLoad(Number(drop.load)) })),
    }));
    return {
      name: exercise.name.trim(),
      sets,
      groups: exercise.groups?.length ? exercise.groups : catalog.get(nameKey(exercise.name))?.groups ?? [],
      totalExerciseLoad: roundLoad(sets.reduce((total, set) => total + setVolume(set), 0)),
    };
  }).filter(exercise => editing || exercise.sets.length);
  return {
    fromTemplate: form.fromTemplate,
    groups: form.groups,
    methodology: form.methodology,
    date: formatDateForDisplay(form.date || todayForInput()),
    athlete: form.athlete.trim(),
    workoutName: form.workoutName.trim(),
    exercises,
    totalSets: exercises.reduce((total, exercise) => total + exercise.sets.filter(set => !set.warmup).length, 0),
    totalLoad: roundLoad(exercises.reduce((total, exercise) => total + exercise.totalExerciseLoad, 0)),
  };
}

function seriesFocus(exerciseKey, setKey) {
  const usesTouch = isAndroid || window.matchMedia('(pointer: coarse)').matches;
  return `${exerciseKey}-${setKey}-${usesTouch ? 'increment' : 'rep'}`;
}

export function AddWorkoutModal({
  onClose, onSave, onDraftChange, initialData, initialDraft, externalDraft, externalDraftVersion = 0,
  initialStorageError, athlete, library, history, historyError, onRetryHistory, onSaveEntry,
  libraryStatus, onRetryLibrary, goals,
}) {
  const dialogRef = useRef(null);
  const sequence = useRef(0);
  const [form, setForm] = useState(() => createForm(initialData ?? initialDraft, athlete));
  const [isDirty, setIsDirty] = useState(Boolean(initialDraft));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [compareWithFirst, setCompareWithFirst] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [storageError, setStorageError] = useState(initialStorageError);
  const [widgetStatus, setWidgetStatus] = useState(null);
  const [appliedExternalVersion, setAppliedExternalVersion] = useState(externalDraftVersion);
  const requestedFocus = useRef('');
  const pendingDraft = useRef(Promise.resolve());
  const closing = useRef(false);

  if (!initialData && externalDraftVersion !== appliedExternalVersion) {
    setAppliedExternalVersion(externalDraftVersion);
    if (externalDraft) {
      setForm(createForm(externalDraft, athlete));
      setIsDirty(true);
    }
  }
  const totalSets = form.exercises.reduce((total, exercise) => total + exercise.sets.filter(set => !set.warmup && set.rep !== '').length, 0);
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

  useEffect(() => {
    if (!isAndroid || initialData) return undefined;
    let active = true;
    getWidgetStatus().then(status => {
      if (active) setWidgetStatus(status);
    });
    return () => { active = false; };
  }, [initialData]);

  async function toggleLockScreenControls(enabled) {
    const updated = await setLockScreenEnabled(enabled);
    setWidgetStatus(updated);
  }

  async function enableLockScreenNotifications() {
    const updated = await requestNotificationPermission();
    setWidgetStatus(updated);
  }

  function updateForm(updated) {
    if (closing.current) return;
    setForm(updated);
    setIsDirty(true);
    if (!initialData) pendingDraft.current = onDraftChange(updated).then(saved => setStorageError(!saved));
  }

  function changeField(name, value) {
    updateForm({ ...form, [name]: value });
  }

  function changeExercise(key, transform) {
    changeField('exercises', form.exercises.map(exercise => exercise.key === key ? transform(exercise) : exercise));
  }

  function addExercise() {
    const key = `added-${++sequence.current}`;
    changeField('exercises', [...form.exercises, { key, name: '', groups: [], sets: [{ key: 'set-0', label: '1', rep: '', load: '' }] }]);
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
      warmup: previousSet?.warmup, drops: previousSet?.drops,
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

  function importTemplate(template, typedExerciseKey) {
    const hasDraft = form.exercises.some(item => (item.key !== typedExerciseKey && item.name)
      || item.sets.some(set => set.rep || set.load));
    if (hasDraft && !window.confirm('Trocar a estrutura atual pela ficha selecionada?')) return;
    const imported = createForm({
      date: form.date, athlete: template.athlete, workoutName: template.name, fromTemplate: true,
      groups: template.groups, methodology: template.methodology,
      exercises: template.exercises.map(item => ({
        ...item, sets: importSeries(item),
      })),
    });
    updateForm(imported);
    setIsImporting(false);
  }

  function applyAdjustment(exercise, index, field, value) {
    const next = exercise.sets[index + 1];
    if (next) {
      if (next.completed && !window.confirm('Alterar a próxima série já concluída?')) return;
      changeSet(exercise, next.key, field, String(value));
      requestedFocus.current = seriesFocus(exercise.key, next.key);
    } else {
      addSet(exercise, { [field]: String(value) });
    }
  }

  async function close() {
    if (isSaving || closing.current) return;
    if (initialData && isDirty && !window.confirm('Descartar as alterações deste treino?')) return;
    closing.current = true;
    await pendingDraft.current;
    onClose();
  }

  async function discardDraft() {
    if (!window.confirm('Descartar este rascunho de treino?')) return;
    if (await onDraftChange(null)) onClose();
    else setStorageError(true);
  }

  async function submit(event) {
    event.preventDefault();
    if (isSaving || closing.current) return;
    if (form.exercises.some(exercise => exercise.sets.some(set => {
      const drops = set.drops ?? [];
      const started = set.rep !== '' || set.load !== '' || drops.some(drop => drop.rep !== '' || drop.load !== '');
      return drops.length && started && (set.rep === '' || drops.some(drop => drop.rep === '' || drop.load === ''));
    }))) {
      setSaveError('Complete ou remova as quedas e informe as repetições da série inicial.');
      return;
    }
    setIsSaving(true);
    setSaveError('');
    try {
      const workout = serializeWorkout(form, library.exercises, Boolean(initialData));
      if (!initialData && !workout.exercises.length) {
        setSaveError('Registre as repetições de pelo menos uma série.');
        setIsSaving(false);
        return;
      }
      await onSave(workout);
    } catch {
      setSaveError('Não foi possível salvar o treino. Seus dados continuam no formulário. Tente novamente.');
      setIsSaving(false);
    }
  }

  const availableTemplates = initialData ? [] : library.templates.filter(item =>
    !item.archived && (!form.athlete.trim() || sameName(item.athlete, form.athlete)));
  const templateOption = item => ({
    key: `template-${item.id}`, name: item.name, detail: ['Importar ficha', item.athlete].filter(Boolean).join(' · '), template: item,
  });

  const workoutNameField = (
    <div className="field-workout">
      <SearchableName id="workout-name" label="Nome do treino" value={form.workoutName} required
        placeholder="Digite um nome ou selecione uma ficha"
        options={availableTemplates.filter(item => matchesSearch(item.name, form.workoutName)).map(templateOption)}
        onChange={value => changeField('workoutName', value)} onPick={option => importTemplate(option.template)} />
    </div>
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

          {isAndroid && !initialData && widgetStatus && (
            <div className="training-inline">
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={Boolean(widgetStatus.lockScreenEnabled)}
                  onChange={event => toggleLockScreenControls(event.target.checked)}
                />
                Controles na tela de bloqueio
              </label>
              {widgetStatus.lockScreenEnabled && !widgetStatus.notificationsAllowed && (
                <button type="button" className="button button-secondary" onClick={enableLockScreenNotifications}>
                  Permitir notificação
                </button>
              )}
            </div>
          )}
          {!initialData && <div className="registration-options">
            <button type="button" className="button button-secondary" disabled={isSaving} aria-expanded={isImporting} onClick={() => setIsImporting(!isImporting)}>Importar ficha</button>
            <button type="button" className="button button-secondary" disabled={isSaving} onClick={() => {
              setIsImporting(false);
              document.getElementById('workout-name').focus();
            }}>Criar treino agora</button>
          </div>}
          {isImporting && <div className="training-panel training-form">
            {isAndroid && <label className="field"><span>Atleta da ficha</span>
              <input value={form.athlete} maxLength={50} onChange={event => changeField('athlete', event.target.value)} />
            </label>}
            <TemplatePicker library={library} athlete={form.athlete} onPick={importTemplate} />
            {libraryStatus === 'error' && <button type="button" className="button button-secondary" onClick={onRetryLibrary}>Recarregar biblioteca</button>}
          </div>}
          {historyError && <p className="analysis-message">Comparação histórica indisponível.{' '}
            <button type="button" className="button button-secondary" onClick={onRetryHistory}>Tentar novamente</button>
          </p>}
          <fieldset className="editor-exercises" disabled={isSaving}>
            <legend>Exercícios e séries</legend>
            {form.exercises.map((exercise, exerciseIndex) => {
              const lastSet = exercise.sets.at(-1);
              const reference = history && lastMatchingSession(history, form, initialData?.id, exercise.name);
              const reminder = reference || (history && lastExerciseSession(history, form, initialData?.id, exercise.name));
              const goal = goals[goalKey(form.athlete, exercise.name)];
              const exactTemplates = exercise.name.trim()
                ? availableTemplates.filter(item => searchKey(item.name) === searchKey(exercise.name)).map(templateOption) : [];
              function selectExercise(item) {
                changeExercise(exercise.key, current => ({ ...current, name: item.name, groups: item.groups ?? [] }));
              }
              const canRemoveExercise = Boolean(initialData) || form.exercises.length > 1;

              return (
                <fieldset key={exercise.key} className="editor-exercise">
                  <legend className="sr-only">Exercício {exerciseIndex + 1}</legend>
                  <div className="exercise-name">
                    <SearchableName id={`${exercise.key}-name`} label="Nome do exercício" value={exercise.name}
                      required={exercise.sets.some(set => set.rep !== '' || set.load !== '')} placeholder="Digite ou selecione um exercício"
                      onChange={value => selectExercise({ name: value, groups: library.exercises.get(nameKey(value))?.groups })}
                      options={[...exactTemplates, ...exerciseOptions(library, exercise.name)]}
                      onPick={option => option.template ? importTemplate(option.template, exercise.key) : selectExercise(option.item)} />
                    {canRemoveExercise && (
                      <button type="button" className="icon-button button-danger"
                        aria-label={`Remover exercício ${exerciseIndex + 1}`} onClick={() => removeExercise(exercise.key, exerciseIndex)}>
                        <Trash2 size={19} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <ExerciseCreation library={library} onSave={onSaveEntry} name={exercise.name.trim()} onCreated={selectExercise} />
                  {exercise.name.trim() && <div className="exercise-reference">
                    {reference ? <p><strong>Última vez neste treino</strong> · {reference.workout.workoutName} · {formatDateForDisplay(reference.workout.date)}</p>
                      : reminder ? <p><strong>Último registro do exercício</strong> · {reminder.workout.workoutName} · {formatDateForDisplay(reminder.workout.date)}</p>
                      : history ? <p>Primeiro registro deste exercício.</p>
                        : !historyError && <p>Buscando a última sessão…</p>}
                    {reminder && <ExerciseCard exercise={reminder} caption="Séries da sessão de referência" showVolume={false} />}
                    <p>Volume registrado no exercício <strong>{formatNumber(exercise.sets.reduce((sum, set) => sum + setVolume(set), 0))} kg</strong></p>
                    {history && <details className="training-details"><summary>Ver sugestão de evolução</summary>
                      <p>{liveProgression(history, form, initialData?.id, exercise.name, goal).message}</p>
                    </details>}
                  </div>}
                  {exercise.sets.map((set, index) => {
                    const priorSet = reminder?.sets.filter(item => Boolean(item.warmup) === Boolean(set.warmup))[exerciseSeriesIndex(form.exercises, exerciseIndex, index)];
                    const earlier = exercise.sets.slice(0, index).filter(item => item.completed && Boolean(item.warmup) === Boolean(set.warmup));
                    const currentReference = compareWithFirst ? earlier[0] : earlier.at(-1);
                    return <div className="series-entry" key={set.key}>
                    {reference && priorSet && set.rep !== '' && <SeriesComparison title="Última vez nesta série" current={set} previous={priorSet} showValues />}
                    {reminder && !priorSet && <p className="analysis-message">Sem série correspondente</p>}
                    <div className="set-grid set-row">
                      <span className="field"><span>Série</span><strong className="set-index">{set.label}</strong></span>
                      <div className="field"><label htmlFor={`${exercise.key}-${set.key}-rep`}>Repetições</label><div className="rep-stepper" role="group" aria-label={`Série ${set.label}`}>
                        <button className="rep-step" type="button" aria-label={`Diminuir repetições da série ${set.label}`}
                          aria-disabled={(Number(set.rep) || 0) <= (set.minimumReps ?? 0)}
                          onClick={() => stepReps(exercise, set, -1)}>
                          <Minus size={20} aria-hidden="true" />
                        </button>
                        <input id={`${exercise.key}-${set.key}-rep`} aria-label={`Repetições da série ${set.label}`}
                          type="number" min={set.minimumReps ?? 0} step="1" inputMode="numeric" value={set.rep}
                          onChange={event => changeSet(exercise, set.key, 'rep', event.target.value)} />
                        <button id={`${exercise.key}-${set.key}-increment`} className="rep-step rep-increment" type="button"
                          aria-label={`Aumentar repetições da série ${set.label}`} onClick={() => stepReps(exercise, set, 1)}>
                          <Plus size={20} aria-hidden="true" />
                        </button>
                      </div></div>
                      <label className="field"><span>Carga (kg)</span><input aria-label={`Carga em kg da série ${set.label}`} type="number" step="0.001" inputMode="decimal" min="-999999999.999" max="999999999.999"
                        placeholder="0" value={set.load}
                        onChange={event => changeSet(exercise, set.key, 'load', event.target.value)}
                      /></label>
                      {(initialData || exercise.sets.length > 1) && (
                        <button type="button" className="icon-button button-danger" aria-label={`Remover série ${set.label}`}
                          onClick={() => removeSet(exercise, index)}>
                          <X size={19} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className="training-inline">
                      <label className="check-line"><input type="checkbox" checked={Boolean(set.warmup)}
                        onChange={event => changeSet(exercise, set.key, 'warmup', event.target.checked)} /> Aquecimento</label>
                      <label className="check-line"><input type="checkbox" checked={Boolean(set.drops?.length)}
                        onChange={event => {
                          if (event.target.checked) changeSet(exercise, set.key, 'drops', [{ key: `added-${++sequence.current}`, rep: '', load: '' }]);
                          else if (!set.drops.some(drop => drop.rep !== '' || drop.load !== '') || window.confirm('Descartar as quedas desta série?')) {
                            changeSet(exercise, set.key, 'drops', []);
                          }
                        }} /> Dropset</label>
                    </div>
                    {(set.drops ?? []).map((drop, dropIndex) => <div className="drop-row" key={drop.key}>
                      <strong>Queda {dropIndex + 1}</strong>
                      {['rep', 'load'].map(field => <label className="field" key={field}>
                        <span>{field === 'rep' ? 'Repetições' : 'Carga (kg)'}</span>
                        <input type="number" min="0" max={field === 'load' ? '999999999.999' : undefined}
                          step={field === 'rep' ? '1' : '0.001'} value={drop[field]}
                          onChange={event => changeSet(exercise, set.key, 'drops', set.drops.map(item =>
                            item.key === drop.key ? { ...item, [field]: event.target.value } : item))} />
                      </label>)}
                      <button type="button" className="icon-button button-danger" aria-label={`Remover queda ${dropIndex + 1}`}
                        onClick={() => changeSet(exercise, set.key, 'drops', set.drops.filter(item => item.key !== drop.key))}><X size={19} /></button>
                    </div>)}
                    {!!set.drops?.length && <button type="button" className="button button-secondary"
                      onClick={() => changeSet(exercise, set.key, 'drops', [...set.drops, { key: `added-${++sequence.current}`, rep: '', load: '' }])}>Adicionar queda</button>}
                    {set.rep !== '' && <details className="training-details">
                      <summary>Insights da série {set.label}{set.completed ? ' · Concluída' : ''}</summary>
                      <div className="training-form">
                        <label className="field"><span>Esforço percebido (opcional)</span>
                          <select value={set.effort ?? ''} onChange={event => changeSet(exercise, set.key, 'effort', event.target.value === '' ? null : Number(event.target.value))}>
                            <option value="">Sem nota</option>{Array.from({ length: 11 }, (_, effort) => <option key={effort} value={effort}>{effort}/10</option>)}
                          </select>
                        </label>
                        <button type="button" className="button button-secondary"
                          onClick={() => changeSet(exercise, set.key, 'completed', !set.completed)}>{set.completed ? 'Desmarcar conclusão' : 'Concluir série'}</button>
                        {set.completed && <>
                          {earlier.length > 0 && <>
                            <label className="check-line"><input type="checkbox" checked={compareWithFirst} onChange={event => setCompareWithFirst(event.target.checked)} /> Comparar com a primeira série concluída</label>
                            <SeriesComparison title="Entre séries de hoje" current={set} previous={currentReference} />
                          </>}
                          <RestSuggestion set={set} previous={earlier.at(-1)} onStart={seconds => changeField('timer', { seconds, endsAt: Date.now() + seconds * 1000 })} />
                        </>}
                        <AdjustmentGuide current={set} previous={priorSet} increment={goal?.increment}
                          onApply={(field, value) => applyAdjustment(exercise, index, field, value)} />
                      </div>
                    </details>}
                    {set.rep === '' && priorSet && <AdjustmentGuide current={set} previous={priorSet} increment={goal?.increment}
                      onApply={(field, value) => applyAdjustment(exercise, index, field, value)} />}
                    </div>;
                  })}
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
            <button id="add-exercise" className="button button-add-exercise" type="button" onClick={() => addExercise()}>
              <Plus size={20} aria-hidden="true" /> Adicionar exercício
            </button>
          </fieldset>

          <details className="training-details workout-metadata">
            <summary>Classificar treino</summary>
            <SelectField label="Metodologia" values={library.methods} value={form.methodology ?? ''} onChange={value => changeField('methodology', value || null)} first="Sem metodologia" />
            <GroupFields groups={library.groups} selected={form.groups} onChange={value => changeField('groups', value)} />
          </details>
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
          {form.timer && <RestTimer timer={form.timer} onChange={value => changeField('timer', value)} />}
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
