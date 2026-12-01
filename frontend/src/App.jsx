import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ClipboardList, Dumbbell, Plus, RotateCcw } from 'lucide-react';
import { Header } from './components/header';
import { Pagination } from './components/pagination';
import { WorkoutRow } from './components/workoutRow';
import { AddWorkoutModal } from './components/addWorkoutModal';
import { formatDateForDisplay, formatNumber, todayForInput } from './data/workoutFormat';
import { deleteWorkout, isAndroid, listWorkouts, saveWorkout, writeDraft } from './data/workoutStore';
import './App.css';

const itemsPerPage = 10;

export default function BuildUpApp({ initialDraft }) {
  const [query, setQuery] = useState({ page: 1 });
  const [result, setResult] = useState(null);
  const [latest, setLatest] = useState(null);
  const [draft, setDraft] = useState(initialDraft);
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

  async function repeatLatest() {
    const repeated = {
      date: todayForInput(),
      athlete: latest.athlete,
      workoutName: latest.workoutName,
      exercises: latest.exercises.map(exercise => ({
        ...exercise,
        sets: exercise.sets.length ? exercise.sets : [{ label: '1', rep: '', load: '' }],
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
    await saveWorkout(data, edited?.id);

    if (!edited) {
      setDraft(null);
      if (!isAndroid) await saveDraft(null);
    }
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
      <a className="skip-link" href="#historico">Pular para o histórico</a>
      <Header />
      <main className="shell dashboard" id="inicio">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-art" aria-hidden="true" />
          <div className="hero-copy">
            <h1 id="hero-title">Diário de<br />treino<span>.</span></h1>
            <p>Registre séries, repetições e cargas a cada treino.</p>
            <div className="hero-actions">
              <button ref={registerButton} className="button button-primary hero-action" onClick={openRegistration}>
                <Plus size={22} aria-hidden="true" />
                {draft ? 'Continuar registro' : 'Registrar treino'}
                <ArrowRight className="hero-action-arrow" size={19} aria-hidden="true" />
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
                  <ClipboardList size={30} aria-hidden="true" />
                  <strong>Nenhum treino registrado</strong>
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
                      onEdit={() => setEditor({ initialData: workout })}
                      onDelete={() => handleDeleteWorkout(workout.id)}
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
                        <span>{exercise.sets.length} {exercise.sets.length === 1 ? 'série' : 'séries'}</span>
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
      </main>

      <div className="mobile-actions">
        <button ref={mobileRegisterButton} className="button button-primary" type="button" onClick={openRegistration}>
          <Plus size={23} aria-hidden="true" /> {draft ? 'Continuar treino' : 'Registrar treino'}
        </button>
      </div>

      {editor && (
        <AddWorkoutModal
          initialData={editor.initialData}
          initialDraft={editor.initialDraft}
          initialStorageError={editor.storageError}
          athlete={editor.athlete}
          onDraftChange={saveDraft}
          onClose={closeEditor}
          onSave={handleSaveWorkout}
        />
      )}
    </>
  );
}
