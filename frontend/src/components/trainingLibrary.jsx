import { useState } from 'react';
import { Plus } from 'lucide-react';
import { exerciseOptions, matchesSearch } from '../data/catalog';
import { SearchableName } from './searchableName';
import { sameName, nameKey } from '../data/trainingStats';

export function SelectField({ label, values, value, onChange, first = 'Todos' }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={event => onChange(event.target.value)}>
        <option value="">{first}</option>
        {value && !values.includes(value) && <option value={value}>{value}</option>}
        {values.map(item => <option key={item} value={item}>{item}</option>)}
      </select>
    </label>
  );
}

export function GroupFields({ groups, selected, onChange }) {
  return <fieldset className="group-fields">
    <legend>Grupos musculares</legend>
    <div className="choices">
      {[...new Set([...groups, ...selected])].map(group => <label key={group}>
        <input type="checkbox" checked={selected.includes(group)}
          onChange={() => onChange(selected.includes(group) ? selected.filter(item => item !== group) : [...selected, group])} />
        {group}
      </label>)}
    </div>
  </fieldset>;
}

function CatalogEditor({ library, onSave, initial, onCreated }) {
  const [kind, setKind] = useState(initial?.kind ?? 'exercise');
  const [name, setName] = useState(initial?.name ?? '');
  const [equipment, setEquipment] = useState(initial?.equipment ?? '');
  const [groups, setGroups] = useState(initial?.groups ?? []);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim() || busy) return;
    setBusy(true);
    setStatus('');
    try {
      const existing = library.catalogEntries.find(item => item.kind === kind && sameName(item.name, name));
      if (existing?.archived) {
        setStatus('Restaure este cadastro em Gerenciar catálogo.');
        return;
      }
      if (existing && (!initial?.id || initial.id !== existing.id)) {
        setStatus('Já existe um cadastro com esse nome.');
        return;
      }
      const item = await onSave({ id: initial?.id, name: name.trim(), kind, groups: kind === 'exercise' ? groups : [], equipment: kind === 'exercise' ? equipment.trim() : '' });
      setName('');
      setEquipment('');
      setGroups([]);
      setStatus('Cadastro salvo.');
      onCreated?.(item);
    } catch (error) {
      setStatus(error.status === 409 ? 'Já existe um cadastro com esse nome.' : 'Falha ao salvar. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="training-form">
    {!initial && <label className="field"><span>Tipo de cadastro</span>
      <select value={kind} onChange={event => { setKind(event.target.value); setStatus(''); }}>
        <option value="exercise">Exercício</option><option value="group">Grupo muscular</option><option value="method">Metodologia</option>
      </select>
    </label>}
    <label className="field"><span>Nome do cadastro</span><input value={name} maxLength={100} onChange={event => setName(event.target.value)} /></label>
    {kind === 'exercise' && <>
      <label className="field"><span>Equipamento (opcional)</span><input maxLength={100} value={equipment} onChange={event => setEquipment(event.target.value)} /></label>
      <GroupFields groups={library.groups} selected={groups} onChange={setGroups} />
    </>}
    <button type="button" className="button button-primary" onClick={save} disabled={busy || !name.trim()}>Salvar cadastro</button>
    <p role="status">{status}</p>
  </div>;
}

export function ExerciseCreation({ library, onSave, name, onCreated, label = 'Criar exercício' }) {
  const [isCreating, setIsCreating] = useState(false);
  return <div className="catalog-control">
    <button type="button" className="button button-secondary" aria-expanded={isCreating} onClick={() => setIsCreating(!isCreating)}>
      {isCreating ? 'Cancelar criação' : label}
    </button>
    {isCreating && <CatalogEditor library={library} onSave={onSave} initial={{ kind: 'exercise', name }} onCreated={item => {
      onCreated(item);
      setIsCreating(false);
    }} />}
  </div>;
}

export function ExercisePicker({ library, onPick, onSave }) {
  const [search, setSearch] = useState('');
  function add(item) {
    onPick(item);
    setSearch('');
  }
  return <div className="catalog-control">
    <SearchableName label="Adicionar exercício" value={search} onChange={setSearch} placeholder="Digite ou selecione um exercício"
      options={exerciseOptions(library, search)} onPick={option => add(option.item)} />
    <ExerciseCreation library={library} onSave={onSave} name={search.trim()} onCreated={add} />
  </div>;
}

export function TemplatePicker({ library, athlete, onPick, allowArchived = false }) {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const [method, setMethod] = useState('');
  const templates = library.templates.filter(item => (allowArchived || !item.archived)
    && sameName(item.athlete, athlete)
    && nameKey(item.name).includes(nameKey(search))
    && (!group || item.groups.includes(group) || item.exercises.some(exercise => exercise.groups.includes(group)))
    && (!method || sameName(item.methodology, method)));

  return <div className="training-form">
    <div className="filter-fields">
      <label className="field"><span>Buscar ficha por nome</span><input value={search} onChange={event => setSearch(event.target.value)} /></label>
      <SelectField label="Grupo muscular" values={library.groups} value={group} onChange={setGroup} />
      <SelectField label="Metodologia" values={library.methods} value={method} onChange={setMethod} />
    </div>
    {!templates.length && <p className="training-empty">Nenhuma ficha encontrada para este atleta.</p>}
    {[...new Set(templates.map(item => item.methodology || 'Sem metodologia'))].map(category => (
      <section key={category} className="template-category">
        <h3>{category}</h3>
        <ul className="training-list template-list">
          {templates.filter(item => (item.methodology || 'Sem metodologia') === category).map(item => (
            <li key={item.id}>
              <button type="button" className="button button-secondary" onClick={() => onPick(item)}>
                {item.name}{item.archived ? ' · Arquivada' : ''}
              </button>
              <small>{[...new Set([...item.groups, ...item.exercises.flatMap(exercise => exercise.groups)])].join(', ')}</small>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>;
}

function TemplateEditor({ initial, athlete, library, onSave, onClose, onDelete }) {
  const [form, setForm] = useState(initial ?? { kind: 'template', name: '', athlete, groups: [], methodology: null, exercises: [], archived: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key, value) => setForm({ ...form, [key]: value });
  const changeExercise = (index, next) => update('exercises', form.exercises.map((item, i) => i === index ? next : item));

  async function save(event) {
    event.preventDefault();
    if (!form.exercises.length || !form.name.trim() || busy) return;
    const exercises = form.exercises.map(item => {
      if (!item.series) return item;
      const count = item.sets || 1;
      return { ...item, sets: count, series: Array.from({ length: count },
        (_, index) => item.series[index] ?? { warmup: false, dropCount: 0 }) };
    });
    const removesStructure = form.exercises.some(item => item.series?.slice(item.sets || 1)
      .some(series => series.warmup || series.dropCount));
    if (removesStructure && !window.confirm('Remover os aquecimentos ou dropsets excedentes desta ficha?')) return;
    setBusy(true);
    setError('');
    try {
      await onSave({ ...form, name: form.name.trim(), athlete: athlete.trim(), exercises });
      onClose();
    } catch (error) {
      setError(error.status === 409 ? 'Já existe uma ficha com esse nome para este atleta.' : 'Falha ao salvar a ficha. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return <form className="training-form training-panel" onSubmit={save}>
    <h3>{initial ? 'Editar ficha' : 'Nova ficha'}</h3>
    <label className="field"><span>Nome da ficha</span><input required maxLength={100} value={form.name} onChange={event => update('name', event.target.value)} /></label>
    <SelectField label="Metodologia" values={library.methods} value={form.methodology ?? ''} onChange={value => update('methodology', value || null)} first="Sem metodologia" />
    <GroupFields groups={library.groups} selected={form.groups} onChange={value => update('groups', value)} />
    <ol className="training-list planned-exercises">
      {form.exercises.map((item, index) => <li key={`${index}-${item.name}`}>
        <strong>{item.name}</strong>
        <label className="field"><span>Séries planejadas</span><input type="number" min="1" max={Math.max(100, item.series?.length ?? 0)} value={item.sets ?? ''}
          onChange={event => changeExercise(index, { ...item, sets: event.target.value ? Number(event.target.value) : null })} /></label>
        <button type="button" className="button button-secondary" disabled={index === 0} onClick={() => {
          const exercises = [...form.exercises];
          [exercises[index - 1], exercises[index]] = [exercises[index], exercises[index - 1]];
          update('exercises', exercises);
        }}>Subir</button>
        <button type="button" className="button button-secondary" onClick={() => update('exercises', form.exercises.filter((_, i) => i !== index))}>Remover</button>
      </li>)}
    </ol>
    <ExercisePicker library={library} onSave={onSave} onPick={item => update('exercises', [...form.exercises, { name: item.name, groups: item.groups, sets: null }])} />
    {initial && <label className="check-line"><input type="checkbox" checked={form.archived} onChange={event => update('archived', event.target.checked)} /> Arquivar ficha</label>}
    <div className="training-inline">
      <button className="button button-primary" type="submit" disabled={busy || !form.exercises.length}>Salvar ficha</button>
      <button className="button button-secondary" type="button" onClick={onClose}>Cancelar</button>
      {initial && <button className="button button-danger" type="button" disabled={busy}
        onClick={async () => {
          if (!window.confirm(`Excluir a ficha “${initial.name}”? Os treinos já registrados ficam no histórico.`)) return;
          setBusy(true);
          try {
            await onDelete(initial);
            onClose();
          } catch {
            setError('Falha ao excluir a ficha. Tente novamente.');
          } finally {
            setBusy(false);
          }
        }}>Excluir ficha</button>}
    </div>
    {error && <p role="alert" className="form-error">{error}</p>}
  </form>;
}

function CatalogManager({ library, onSave, onRemove }) {
  const [type, setType] = useState('exercise');
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const items = library.catalogEntries.filter(item => item.kind === type && matchesSearch(item.name, query));

  async function remove(item) {
    if (busy || (!item.archived && !window.confirm(`Excluir “${item.name}” do catálogo? Os treinos já registrados ficam no histórico.`))) return;
    setBusy(true);
    setStatus('');
    try {
      await onRemove(item);
      if (editor?.id && editor.id === item.id) setEditor(null);
      setStatus(item.archived ? 'Cadastro restaurado.' : 'Cadastro excluído.');
    } catch {
      setStatus('Não foi possível atualizar o catálogo. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return <details className="training-panel training-details">
    <summary>Gerenciar catálogo</summary>
    <div className="training-form">
      <div className="filter-fields">
        <label className="field"><span>Tipo de cadastro</span>
          <select value={type} onChange={event => { setType(event.target.value); setEditor(null); }}>
            <option value="exercise">Exercícios</option><option value="group">Grupos musculares</option><option value="method">Metodologias</option>
          </select>
        </label>
        <label className="field"><span>Buscar cadastro</span><input value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      <p role="status">{status}</p>
      {!items.length && <p>Nenhum cadastro encontrado.</p>}
      <ul className="training-list catalog-list">
        {items.map(item => <li key={item.name}>
          <span>{item.name}{item.archived ? ' · Excluído' : ''}</span>
          {item.id && !item.builtIn && <button className="button button-secondary" type="button" aria-label={`Editar ${item.name}`}
            disabled={busy} onClick={() => setEditor(item)}>Editar</button>}
          <button className={`button ${item.archived ? 'button-secondary' : 'button-danger'}`} type="button"
            aria-label={`${item.archived ? 'Restaurar' : 'Excluir'} ${item.name}`} disabled={busy} onClick={() => remove(item)}>
            {item.archived ? 'Restaurar' : 'Excluir'}
          </button>
        </li>)}
      </ul>
      <button className="button button-secondary" type="button" disabled={busy} onClick={() => setEditor({ kind: type, name: query.trim() })}>Novo cadastro</button>
      {editor && <CatalogEditor key={editor.id ?? editor.kind} library={library} onSave={onSave} initial={editor} onCreated={() => setEditor(null)} />}
    </div>
  </details>;
}

export function TrainingLibrary({ library, onSave, onRemove, onImport, initialAthlete }) {
  const [selectedAthlete, setAthlete] = useState(null);
  const athlete = selectedAthlete ?? initialAthlete ?? '';
  const [editor, setEditor] = useState(null);

  return <section className="training-screen" id="meus-treinos" tabIndex={-1} aria-labelledby="library-title">
    <div className="screen-heading">
      <h1 id="library-title">Meus treinos</h1>
      <p>Crie fichas para começar seus treinos com os exercícios já preenchidos.</p>
    </div>
    <div className="training-panel training-form">
      <div className="training-inline library-actions">
        <label className="field"><span>Atleta</span><input value={athlete} disabled={!!editor} maxLength={50} onChange={event => setAthlete(event.target.value)} placeholder="Seu nome" /></label>
        <button className="button button-primary" type="button" onClick={() => { setAthlete(athlete); setEditor({ initial: null }); }}>
          <Plus size={18} aria-hidden="true" /> Nova ficha
        </button>
      </div>
      <TemplatePicker library={library} athlete={athlete} allowArchived onPick={initial => { setAthlete(athlete); setEditor({ initial }); }} />
    </div>
    {editor && <TemplateEditor key={editor.initial?.id ?? 'new'} initial={editor.initial} athlete={athlete} library={library}
      onSave={onSave} onDelete={onRemove} onClose={() => setEditor(null)} />}
    {editor?.initial && !editor.initial.archived && <button className="button button-secondary" type="button" onClick={() => onImport(editor.initial)}>Iniciar treino com esta ficha</button>}
    <CatalogManager library={library} onSave={onSave} onRemove={onRemove} />
  </section>;
}
