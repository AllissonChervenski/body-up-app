import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { App as AndroidApp } from '@capacitor/app';
import { ClipboardList, Dumbbell, Plus, RotateCcw } from 'lucide-react';
import { Header } from './components/header';
import { Pagination } from './components/pagination';
import { WorkoutRow } from './components/workoutRow';
import { PostWorkoutDialog, PostWorkoutGoals } from './components/postWorkout';
import { Evolution } from './components/evolution';
import { TrainingLibrary } from './components/trainingLibrary';
import { builtInExercises, builtInGroups, builtInMethods } from './data/catalog';
import { nameKey, sameName } from './data/trainingStats';
import { AddWorkoutModal } from './components/addWorkoutModal';
import { formatDateForDisplay, formatDateForInput, formatNumber, importSeries, plannedExercises, todayForInput } from './data/workoutFormat';
import { allWorkouts, consumeWidgetAction, deleteLibraryEntry, deleteWorkout, isAndroid, listWorkouts, readFreshDraft, readGoals, readLibrary, saveLibraryEntry, saveWorkout, subscribeNativeJournal, subscribeWidgetActions, writeDraft, writeGoal, readPostWorkout, writePostWorkout } from './data/workoutStore';
import './App.css';
import './training.css';

const itemsPerPage = 10;

function screenFromHash() {
  if (window.location.hash === '#evolucao') return 'evolution';
  if (window.location.hash === '#meus-treinos') return 'library';
  return 'home';
}

function subscribeToScreen(onChange) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function mergeLibrary(entries) {
  const catalog = new Map();
  const key = item => JSON.stringify([item.kind, nameKey(item.name)]);
  const builtIn = [...builtInExercises,
    ...builtInGroups.map(name => ({ kind: 'group', name })),
    ...builtInMethods.map(name => ({ kind: 'method', name }))];
  builtIn.forEach(item => catalog.set(key(item), { ...item, builtIn: true }));
  entries.filter(item => item.kind !== 'template').forEach(item => {
    const previous = catalog.get(key(item));
    catalog.set(key(item), { ...previous, ...item, builtIn: Boolean(previous?.builtIn) });
  });
  const catalogEntries = [...catalog.values()];
  const active = catalogEntries.filter(item => !item.archived);
  return {
    catalogEntries,
    exercises: new Map(active.filter(item => item.kind === 'exercise').map(item => [nameKey(item.name), item])),
    historyExercises: new Map(catalogEntries.filter(item => item.kind === 'exercise').map(item => [nameKey(item.name), item])),
    groups: active.filter(item => item.kind === 'group').map(item => item.name),
    methods: active.filter(item => item.kind === 'method').map(item => item.name),
    templates: entries.filter(entry => entry.kind === 'template'),
  };
}

function emptySeries(count) {
  return Array.from({ length: count || 1 }, (_, index) => ({ label: String(index + 1), rep: '', load: '' }));
}

export default function BuildUpApp({ initialDraft }) {
  const [query, setQuery] = useState({ page: 1 });
  const [result, setResult] = useState(null);
  const [latest, setLatest] = useState(null);
  const [draft, setDraft] = useState(initialDraft);
  const [draftSyncVersion, setDraftSyncVersion] = useState(0);
  const [pendingWidgetAction, setPendingWidgetAction] = useState(null);
  const screen = useSyncExternalStore(subscribeToScreen, screenFromHash);
  const [entries, setEntries] = useState([]);
  const [libraryStatus, setLibraryStatus] = useState('loading');
  const [libraryAttempt, setLibraryAttempt] = useState(0);
  const [analysisHistory, setAnalysisHistory] = useState(null);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [insightId, setInsightId] = useState(null);
  const [savedWorkout, setSavedWorkout] = useState(null);
  const [postSettings, setPostSettings] = useState({});
  const [goals, setGoals] = useState({});
  const [templateOffer, setTemplateOffer] = useState(null);
  const [templateError, setTemplateError] = useState('');
  const [templateSaving, setTemplateSaving] = useState(false);
  const library = mergeLibrary(entries);
  const [editor, setEditor] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState(null);
  const registerButton = useRef(null);
  const mobileRegisterButton = useRef(null);
  const { page } = query;
  const isLoading = result?.query !== query;
  const latestIsCurrent = page !== 1 || (!isLoading && !result?.error);
  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / itemsPerPage));

  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      try {
        const { data, total } = await listWorkouts(query.page, itemsPerPage, controller.signal);
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(total / itemsPerPage));
        if (query.page > lastPage) {
          setQuery({ page: lastPage });
          return;
        }
        if (query.page === 1) setLatest(data[0] ?? null);
        setResult({ query, workouts: data, total });
      } catch {
        if (!controller.signal.aborted) setResult({ query, error: true });
      }
    }

    loadHistory();
    return () => controller.abort();
  }, [query]);

  const needsAnalysis = screen === 'evolution' || !!editor || insightId !== null;
  const analysisResult = analysisHistory?.revision === historyRevision ? analysisHistory : null;

  useEffect(() => {
    const controller = new AbortController();
    readLibrary(controller.signal).then(data => {
      if (controller.signal.aborted) return;
      setEntries(data);
      setLibraryStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setLibraryStatus('error');
    });
    return () => controller.abort();
  }, [libraryAttempt]);

  useEffect(() => {
    let active = true;
    readPostWorkout().then(data => { if (active) setPostSettings(data); }).catch(() => {});
    readGoals().then(data => { if (active) setGoals(data); }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isAndroid) return undefined;
    let active = true;
    const refreshFromNative = async () => {
      const fresh = await readFreshDraft();
      if (!active) return;
      setDraft(fresh);
      setDraftSyncVersion(version => version + 1);
    };

    const unsubscribeJournal = subscribeNativeJournal(() => {
      refreshFromNative();
    });
    const appStateHandle = typeof AndroidApp?.addListener === 'function'
      ? Promise.resolve(AndroidApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) refreshFromNative();
      }))
      : null;

    consumeWidgetAction().then(action => {
      if (active && action) setPendingWidgetAction(action);
    });
    const unsubscribeWidget = subscribeWidgetActions(action => {
      if (active && action) setPendingWidgetAction(action);
    });

    return () => {
      active = false;
      unsubscribeJournal();
      unsubscribeWidget();
      if (appStateHandle) appStateHandle.then(listener => listener?.remove?.()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (!pendingWidgetAction) return;
    if (pendingWidgetAction === 'repeat_latest' && !latestIsCurrent) return;
    const action = pendingWidgetAction;
    setPendingWidgetAction(null);

    if (action === 'open_library') {
      setEditor(null);
      window.location.hash = '#meus-treinos';
      return;
    }

    let cancelled = false;
    readFreshDraft().then(fresh => {
      if (cancelled) return;
      setDraft(fresh);
      setDraftSyncVersion(version => version + 1);
      if (action === 'repeat_latest' && !fresh && latest) {
        const repeated = {
          date: todayForInput(),
          athlete: latest.athlete,
          workoutName: latest.workoutName,
          groups: latest.groups,
          methodology: latest.methodology,
          exercises: latest.exercises.map(exercise => ({
            ...exercise,
            sets: exercise.sets.length
              ? exercise.sets.map(({ label, rep, load, warmup, drops }) => ({ label, rep, load, warmup, drops }))
              : emptySeries(1),
          })),
        };
        saveDraft(repeated).then(stored => {
          if (!cancelled) setEditor({ initialDraft: repeated, storageError: !stored });
        });
        return;
      }
      setEditor({ initialDraft: fresh, athlete: latest?.athlete });
    });
    return () => { cancelled = true; };
  }, [pendingWidgetAction, latestIsCurrent, latest]);

  useEffect(() => {
    if (!needsAnalysis || analysisResult) return;
    const controller = new AbortController();
    allWorkouts(controller.signal).then(data => {
      if (!controller.signal.aborted) setAnalysisHistory({ data, revision: historyRevision });
    }).catch(() => {
      if (!controller.signal.aborted) setAnalysisHistory({ error: true, revision: historyRevision });
    });
    return () => controller.abort();
  }, [needsAnalysis, historyRevision, analysisResult]);

  async function saveEntry(entry) {
    const saved = await saveLibraryEntry(entry);
    setEntries(current => [...current.filter(item => item.id !== saved.id), saved]);
    return saved;
  }

  async function removeEntry(entry) {
    if (entry.kind === 'method' && !entry.builtIn) {
      await saveEntry({ ...entry, archived: !entry.archived });
      return;
    }
    if (entry.builtIn && !entry.archived) {
      const { builtIn: _builtIn, ...record } = entry;
      await saveEntry({ ...record, archived: true });
      return;
    }
    await deleteLibraryEntry(entry.id);
    setEntries(current => current.filter(item => item.id !== entry.id));
  }

  async function addPostGoal(goal) {
    setPostSettings(await writePostWorkout(current => ({ ...current, goals: [...(current.goals ?? []), goal] })));
  }

  async function saveGoal(key, value) {
    await writeGoal(key, value);
    setGoals(current => ({ ...current, [key]: value }));
  }

  async function saveAsTemplate(workout) {
    if (templateSaving) return;
    const previous = library.templates.find(item => sameName(item.athlete, workout.athlete) && sameName(item.name, workout.workoutName));
    if (previous && !window.confirm('Atualizar a ficha existente com a estrutura deste treino?')) return;
    setTemplateSaving(true);
    setTemplateError('');
    try {
      await saveEntry({ kind: 'template', id: previous?.id, name: workout.workoutName, athlete: workout.athlete,
        groups: workout.groups ?? [], methodology: workout.methodology, archived: false,
        exercises: plannedExercises(workout) });
      setTemplateOffer(null);
      setNotice({ text: 'Ficha salva em Meus treinos.' });
    } catch (error) {
      const message = error.status === 409 ? 'Já existe uma ficha com esse nome. Atualize a biblioteca e tente novamente.' : 'Falha ao salvar a ficha. O treino está salvo no histórico.';
      setTemplateError(message);
      setNotice({ text: message, error: true });
    } finally {
      setTemplateSaving(false);
    }
  }

  async function saveDraft(value) {
    if (value) setDraft(value);
    try {
      await writeDraft(value);
      if (!value) setDraft(null);
      return true;
    } catch {
      return false;
    }
  }

  function openRegistration() {
    setEditor({ initialDraft: draft, athlete: latest?.athlete });
  }

  async function importTemplate(template) {
    if (draft && !window.confirm('Trocar o rascunho atual por esta ficha?')) return;
    const imported = {
      date: todayForInput(), athlete: template.athlete, workoutName: template.name, fromTemplate: true,
      groups: template.groups, methodology: template.methodology,
      exercises: template.exercises.map(exercise => ({ ...exercise, sets: importSeries(exercise) })),
    };
    const stored = await saveDraft(imported);
    setEditor({ initialDraft: imported, storageError: !stored });
  }

  async function repeatLatest() {
    const repeated = {
      date: todayForInput(),
      athlete: latest.athlete,
      workoutName: latest.workoutName,
      groups: latest.groups,
      methodology: latest.methodology,
      exercises: latest.exercises.map(exercise => ({
        ...exercise,
        sets: exercise.sets.length ? exercise.sets.map(({ label, rep, load, warmup, drops }) => ({ label, rep, load, warmup, drops })) : emptySeries(1),
      })),
    };
    const stored = await saveDraft(repeated);
    setEditor({ initialDraft: repeated, storageError: !stored });
  }

  function closeEditor() {
    setEditor(null);
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        const mobileButton = mobileRegisterButton.current;
        if (mobileButton?.getClientRects().length) mobileButton.focus();
        else registerButton.current?.focus();
      }
    });
  }

  async function handleSaveWorkout(data) {
    const edited = editor.initialData;
    const { fromTemplate, ...record } = data;
    const saved = await saveWorkout(record, edited?.id);
    setSavedWorkout(saved);

    if (!edited) {
      setDraft(null);
      if (!isAndroid) await saveDraft(null).catch(() => {});
    }
    if (!edited && !fromTemplate && data.exercises.length) { setTemplateOffer(record); setTemplateError(''); }
    setHistoryRevision(current => current + 1);
    setNotice({ text: edited ? 'Treino atualizado.' : 'Treino salvo no histórico.' });
    setQuery(current => ({ page: edited ? current.page : 1 }));
    if (!edited) setExpandedId(null);
    closeEditor();
  }

  async function handleDeleteWorkout(id) {
    if (deletingId !== null || !window.confirm('Excluir este treino do histórico?')) return;
    setDeletingId(id);
    try {
      await deleteWorkout(id);
      setExpandedId(null);
      setHistoryRevision(current => current + 1);
      setNotice({ text: 'Treino excluído.' });
      setQuery(current => ({ page: current.page }));
    } catch {
      setNotice({ text: 'Não foi possível excluir o treino. Tente novamente.', error: true });
    } finally {
      setDeletingId(null);
    }
  }

  function goToPage(nextPage) {
    setExpandedId(null);
    setQuery({ page: nextPage });
    document.getElementById('historico').focus();
  }

  return (
    <>
      <a className="skip-link" href={screen === 'home' ? '#historico' : screen === 'library' ? '#meus-treinos' : '#evolucao'}>Pular para o conteúdo</a>
      <Header screen={screen} />
      <main className="shell dashboard" id="inicio" tabIndex={-1}>
        {screen !== 'home' && <div className={notice?.error ? 'notice notice-error' : 'notice'} role="status">{notice?.text}</div>}
        {savedWorkout && <section className="training-panel training-inline template-offer" aria-label="Treino registrado">
          <strong>{savedWorkout.workoutName}</strong>
          <button type="button" className="button button-primary" onClick={() => setInsightId(savedWorkout.id)}>Ver insights do treino</button>
          <button type="button" className="button button-secondary" onClick={() => setSavedWorkout(null)}>Dispensar</button>
        </section>}
        {templateOffer && <section className="training-panel training-form template-offer" aria-label="Salvar ficha">
          <p>O treino <strong>{templateOffer.workoutName}</strong> foi salvo. Quer reutilizar sua estrutura?</p>
          <div className="training-inline">
            <button className="button button-primary" type="button" onClick={() => saveAsTemplate(templateOffer)} disabled={templateSaving}>Salvar como ficha</button>
            <button className="button button-secondary" type="button" onClick={() => setTemplateOffer(null)} disabled={templateSaving}>Só manter no histórico</button>
          </div>
          {templateError && <p role="alert" className="form-error">{templateError}</p>}
        </section>}
        {screen === 'library' && <>
          {libraryStatus === 'error' && <button className="button button-secondary" type="button" onClick={() => setLibraryAttempt(current => current + 1)}>Recarregar biblioteca</button>}
          <TrainingLibrary library={library} onSave={saveEntry} onRemove={removeEntry} onImport={importTemplate} initialAthlete={latest?.athlete} />
        </>}
        {screen === 'evolution' && (analysisResult?.data
          ? <>
            <Evolution history={analysisResult.data} library={library} goals={goals} onGoal={saveGoal} />
            <EvolutionGoals history={analysisResult.data} preferences={goals} goals={postSettings.goals ?? []} onAdd={addPostGoal} />
          </>
          : <section className="training-screen" id="evolucao" tabIndex={-1} aria-labelledby="evolution-title">
            <div className="screen-heading"><h1 id="evolution-title">Evolução</h1></div>
            <div className="training-panel training-form">
              <p role="status">{analysisResult?.error ? 'Não foi possível consultar o histórico.' : 'Carregando histórico para análise…'}</p>
              {analysisResult?.error && <button className="button button-secondary" type="button" onClick={() => setHistoryRevision(current => current + 1)}>Tentar novamente</button>}
            </div>
          </section>)}
        {screen === 'home' && <>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">Diário de treino</h1>
            <p>Registre séries, repetições e cargas e acompanhe seu progresso a cada treino.</p>
            <div className="hero-actions">
              <button ref={registerButton} className="button button-primary hero-action" onClick={openRegistration}>
                <Plus size={22} aria-hidden="true" />
                {draft ? 'Continuar registro' : 'Registrar treino'}
              </button>
              {!draft && latestIsCurrent && latest?.exercises.length > 0 && (
                <button className="button hero-repeat" onClick={repeatLatest}>
                  <RotateCcw size={17} aria-hidden="true" /> Repetir último treino
                </button>
              )}
            </div>
          </div>
        </section>

        <div className={notice?.error ? 'notice notice-error' : 'notice'} role="status">{notice?.text}</div>
        <div className="dashboard-grid">
          <section id="historico" tabIndex={-1} className="history" aria-labelledby="history-title">
            <div className="section-heading">
              <h2 id="history-title">Histórico de treinos</h2>
              {result?.total !== undefined && (
                <span className="record-count">
                  {formatNumber(result.total)} {result.total === 1 ? 'treino' : 'treinos'}
                </span>
              )}
            </div>
            <div className="history-panel" aria-busy={isLoading}>
              {isLoading ? (
                <p className="history-state" role="status">Carregando histórico…</p>
              ) : result.error ? (
                <div className="history-state">
                  <strong>Não foi possível carregar o histórico.</strong>
                  <button className="button button-secondary" onClick={() => setQuery({ page })}>
                    <RotateCcw size={16} aria-hidden="true" /> Tentar novamente
                  </button>
                </div>
              ) : result.workouts.length === 0 ? (
                <div className="history-state">
                  <span className="history-state-icon"><ClipboardList size={24} aria-hidden="true" /></span>
                  <strong>Nenhum treino registrado</strong>
                  <p>Seus treinos salvos vão aparecer aqui.</p>
                  <button className="button button-secondary" onClick={openRegistration}>
                    <Plus size={18} aria-hidden="true" /> {draft ? 'Continuar registro' : 'Registrar primeiro treino'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="history-columns history-grid" aria-hidden="true">
                    <span>Treino / Atleta</span>
                    <span>Data</span>
                    <span>Séries</span>
                    <span>Reps</span>
                  </div>
                  {result.workouts.map(workout => (
                    <WorkoutRow
                      key={workout.id}
                      workout={workout}
                      isOpen={expandedId === workout.id}
                      isDeleting={deletingId === workout.id}
                      onToggle={() => setExpandedId(current => current === workout.id ? null : workout.id)}
                      onInsights={() => setInsightId(workout.id)}
                      onEdit={() => setEditor({ initialData: workout })}
                      onDelete={() => handleDeleteWorkout(workout.id)}
                      onExport={workout.exercises.length && !templateSaving ? () => saveAsTemplate(workout) : null}
                    />
                  ))}
                  {totalPages > 1 && (
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      onNext={() => goToPage(page + 1)}
                      onPrevious={() => goToPage(page - 1)}
                    />
                  )}
                </>
              )}
            </div>
          </section>

          <section className="latest" aria-labelledby="latest-title">
            <div className="latest-heading">
              <Dumbbell size={21} aria-hidden="true" />
              <h2 id="latest-title">Último treino</h2>
            </div>
            {latest ? (
              <div className="latest-body">
                <p className="latest-date">{formatDateForDisplay(latest.date)}</p>
                <h3>{latest.workoutName}</h3>
                {latest.exercises.length > 0 && (
                  <ul className="latest-exercises">
                    {latest.exercises.slice(0, 3).map((exercise, index) => (
                      <li key={index}>
                        <span>{exercise.name}</span>
                        <span>{exercise.sets.filter(set => !set.warmup).length} {exercise.sets.filter(set => !set.warmup).length === 1 ? 'série' : 'séries'}</span>
                      </li>
                    ))}
                    {latest.exercises.length > 3 && (
                      <li>+ {latest.exercises.length - 3} {latest.exercises.length === 4 ? 'exercício' : 'exercícios'}</li>
                    )}
                  </ul>
                )}
              </div>
            ) : (
              <p className="latest-body latest-empty">
                {isLoading ? 'Buscando o último registro…' : result.error
                  ? 'Último registro indisponível.' : 'Seu último treino registrado aparecerá aqui.'}
              </p>
            )}
          </section>
        </div>
        </>}
      </main>

      <div className="mobile-actions">
        <button ref={mobileRegisterButton} className="button button-primary" type="button" onClick={openRegistration}>
          <Plus size={23} aria-hidden="true" /> {draft ? 'Continuar treino' : 'Registrar treino'}
        </button>
      </div>

      {insightId !== null && <PostWorkoutDialog key={insightId} id={insightId} history={analysisResult?.data}
        loadingError={analysisResult?.error} onRetry={() => setHistoryRevision(current => current + 1)}
        onClose={() => setInsightId(null)} preferences={goals} settings={postSettings} onAdd={addPostGoal}
        onDays={async days => setPostSettings(await writePostWorkout(current => ({ ...current, days })))} />}
      {editor && (
        <AddWorkoutModal
          initialData={editor.initialData}
          initialDraft={editor.initialDraft}
          externalDraft={draft}
          externalDraftVersion={draftSyncVersion}
          initialStorageError={editor.storageError}
          athlete={editor.athlete}
          library={library}
          goals={goals}
          history={analysisResult?.data}
          historyError={analysisResult?.error}
          onRetryHistory={() => setHistoryRevision(current => current + 1)}
          onSaveEntry={saveEntry}
          libraryStatus={libraryStatus}
          onRetryLibrary={() => setLibraryAttempt(current => current + 1)}
          onDraftChange={saveDraft}
          onClose={closeEditor}
          onSave={handleSaveWorkout}
        />
      )}
    </>
  );
}

function EvolutionGoals({ history, ...props }) {
  const [athlete, setAthlete] = useState('');
  const athletes = [...new Map(history.map(item => [nameKey(item.athlete), item.athlete])).values()];
  const current = athletes.includes(athlete) ? athlete : athletes[0];
  const workout = history.filter(item => sameName(item.athlete, current))
    .sort((a, b) => formatDateForInput(b.date).localeCompare(formatDateForInput(a.date)))[0];
  if (!workout) return null;
  return <section className="training-form">
    {athletes.length > 1 && <label className="field">Praticante<select value={current} onChange={event => setAthlete(event.target.value)}>
      {athletes.map(name => <option key={name}>{name}</option>)}
    </select></label>}
    <PostWorkoutGoals key={workout.id} {...props} {...{ workout, history }} />
  </section>;
}
