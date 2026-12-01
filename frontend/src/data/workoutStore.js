import { Capacitor, registerPlugin } from '@capacitor/core';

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

async function requestWorkouts(path, options) {
  const response = await fetch(`${apiUrl}/workouts${path}`, options);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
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

  const response = await requestWorkouts(`?page=${page}&limit=${limit}`, { signal });
  return response.json();
}

export function saveWorkout(data, id) {
  if (isAndroid) {
    return updateJournal(current => {
      if (id == null) {
        const workout = { ...data, id: crypto.randomUUID() };
        return { workouts: [workout, ...current.workouts], draft: null };
      }

      if (!current.workouts.some(workout => workout.id === id)) throw new Error('Treino não encontrado');
      return {
        ...current,
        workouts: current.workouts.map(workout => workout.id === id ? { ...data, id } : workout),
      };
    });
  }

  return requestWorkouts(id == null ? '' : `/${id}`, {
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

  return requestWorkouts(`/${id}`, { method: 'DELETE' });
}
