import { Capacitor, registerPlugin } from '@capacitor/core';
import { nameKey, sameName } from './trainingStats';

export const isAndroid = Capacitor.getPlatform() === 'android';

const draftKey = 'body-up.workout-draft';
const workoutStorage = registerPlugin('WorkoutStorage');
const apiUrl = (import.meta.env.VITE_API_URL
  || `${window.location.protocol}//${window.location.hostname}:8000`).replace(/\/+$/, '');

let journal;
let pending = Promise.resolve();

async function readJournal() {
  if (!journal) {
    const { value } = await workoutStorage.read();
    journal = value ? JSON.parse(value) : { workouts: [], draft: null };
  }
  return journal;
}

function updateJournal(update) {
  const write = pending.then(async () => {
    const next = update(await readJournal());
    await workoutStorage.save({ value: JSON.stringify(next) });
    journal = next;
  });
  pending = write.catch(() => {});
  return write;
}

async function request(path, options) {
  const response = await fetch(`${apiUrl}${path}`, options);
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response;
}

export async function readDraft() {
  try {
    const draft = isAndroid
      ? (await readJournal()).draft
      : JSON.parse(localStorage.getItem(draftKey));
    return Array.isArray(draft?.exercises) ? draft : null;
  } catch {
    return null;
  }
}

export function writeDraft(draft) {
  if (isAndroid) return updateJournal(current => ({ ...current, draft }));
  if (draft) localStorage.setItem(draftKey, JSON.stringify(draft));
  else localStorage.removeItem(draftKey);
}

export async function listWorkouts(page, limit, signal) {
  if (isAndroid) {
    await pending;
    const { workouts } = await readJournal();
    const start = (page - 1) * limit;
    return { data: workouts.slice(start, start + limit), total: workouts.length };
  }

  const response = await request(`/workouts?page=${page}&limit=${limit}`, { signal });
  return response.json();
}

export function saveWorkout(data, id) {
  if (isAndroid) {
    return updateJournal(current => {
      if (id == null) {
        const workout = { ...data, id: crypto.randomUUID() };
        return { ...current, workouts: [workout, ...current.workouts], draft: null };
      }

      if (!current.workouts.some(workout => workout.id === id)) throw new Error('Treino não encontrado');
      return {
        ...current,
        workouts: current.workouts.map(workout => workout.id === id ? { ...data, id } : workout),
      };
    });
  }

  return request(id == null ? '/workouts' : `/workouts/${id}`, {
    method: id == null ? 'POST' : 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function deleteWorkout(id) {
  if (isAndroid) {
    return updateJournal(current => ({
      ...current,
      workouts: current.workouts.filter(workout => workout.id !== id),
    }));
  }

  return request(`/workouts/${id}`, { method: 'DELETE' });
}

export async function allWorkouts(signal) {
  if (isAndroid) {
    await pending;
    return (await readJournal()).workouts;
  }
  const history = new Map();
  for (let page = 1; ; page += 1) {
    const result = await listWorkouts(page, 100, signal);
    result.data.forEach(workout => history.set(workout.id, workout));
    if (!result.data.length || page * 100 >= result.total) return [...history.values()];
  }
}

export async function readLibrary(signal) {
  if (isAndroid) {
    await pending;
    return (await readJournal()).library ?? [];
  }
  return (await request('/library', { signal })).json();
}

export async function saveLibraryEntry(entry) {
  if (isAndroid) {
    const id = entry.id ?? crypto.randomUUID();
    const saved = { ...entry, id };
    await updateJournal(current => {
      const library = current.library ?? [];
      if (entry.kind === 'method') {
        const existing = library.find(item => item.id === id);
        saved.createdAt = existing ? existing.createdAt : new Date().toISOString();
      }
      const duplicate = library.some(other => other.id !== id && other.kind === entry.kind
        && sameName(other.name, entry.name) && (entry.kind !== 'template' || sameName(other.athlete, entry.athlete)));
      if (duplicate) throw Object.assign(new Error('Nome duplicado'), { status: 409 });
      return { ...current, library: [...library.filter(other => other.id !== id), saved] };
    });
    return saved;
  }
  return (await request(entry.id ? `/library/${entry.id}` : '/library', {
    method: entry.id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  })).json();
}

export async function deleteLibraryEntry(id) {
  if (isAndroid) {
    await updateJournal(current => ({ ...current, library: (current.library ?? []).filter(item => item.id !== id) }));
    return;
  }
  await request(`/library/${id}`, { method: 'DELETE' });
}

export function goalKey(athlete, exercise) {
  return JSON.stringify([nameKey(athlete), nameKey(exercise)]);
}

export async function readGoals() {
  if (isAndroid) return (await readJournal()).goals ?? {};
  try {
    return JSON.parse(localStorage.getItem('body-up.goals')) ?? {};
  } catch {
    return {};
  }
}

export async function writeGoal(key, goal) {
  if (isAndroid) {
    await updateJournal(current => ({ ...current, goals: { ...current.goals, [key]: goal } }));
  } else {
    localStorage.setItem('body-up.goals', JSON.stringify({ ...await readGoals(), [key]: goal }));
  }
}
