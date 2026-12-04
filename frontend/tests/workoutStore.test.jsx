import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('workoutStore Web vs Android parity', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock('@capacitor/core');
  });

  it('persists drafts, goals and workouts via localStorage and fetch on Web', async () => {
    const fetchMock = vi.fn(async (url, options) => {
      if (url.endsWith('/workouts?page=1&limit=10')) {
        return { ok: true, json: async () => ({ data: [{ id: 1, workoutName: 'Push A' }], total: 1 }) };
      }
      if (url.endsWith('/workouts') && options?.method === 'POST') {
        return { ok: true, json: async () => ({ id: 2 }) };
      }
      return { ok: false, status: 500 };
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.doMock('@capacitor/core', () => ({
      Capacitor: { getPlatform: () => 'web' },
      registerPlugin: () => ({}),
    }));

    const store = await import('../src/data/workoutStore.js');
    expect(store.isAndroid).toBe(false);

    store.writeDraft({ workoutName: 'Rascunho Web', exercises: [] });
    expect((await store.readDraft()).workoutName).toBe('Rascunho Web');

    store.writeDraft(null);
    expect(await store.readDraft()).toBeNull();

    const list = await store.listWorkouts(1, 10);
    expect(list.total).toBe(1);
    expect(list.data[0].workoutName).toBe('Push A');

    const key = store.goalKey('Ana', 'Supino reto com barra');
    await store.writeGoal(key, { minReps: 8, maxReps: 12, increment: 2.5 });
    expect((await store.readGoals())[key]).toEqual({ minReps: 8, maxReps: 12, increment: 2.5 });
  });

  it('persists workouts, library duplicates (409) and goals offline on Android', async () => {
    let savedString = null;
    const pluginMock = {
      read: vi.fn(async () => ({ value: savedString })),
      save: vi.fn(async ({ value }) => {
        savedString = value;
      }),
    };
    vi.doMock('@capacitor/core', () => ({
      Capacitor: { getPlatform: () => 'android' },
      registerPlugin: () => pluginMock,
    }));

    const store = await import('../src/data/workoutStore.js');
    expect(store.isAndroid).toBe(true);

    await store.writeDraft({ workoutName: 'Rascunho Offline', exercises: [{ name: 'Agachamento', sets: [] }] });
    expect((await store.readDraft()).workoutName).toBe('Rascunho Offline');

    await store.saveWorkout({ date: '2026-12-01', athlete: 'Ana', workoutName: 'Leg A', totalSets: 1, totalLoad: 100, exercises: [] });
    expect(await store.readDraft()).toBeNull();

    const page = await store.listWorkouts(1, 10);
    expect(page.total).toBe(1);
    expect(page.data[0].workoutName).toBe('Leg A');

    await store.saveLibraryEntry({ kind: 'method', name: 'Cluster Set' });
    await expect(store.saveLibraryEntry({ kind: 'method', name: ' cluster  set ' })).rejects.toMatchObject({ status: 409 });

    const key = store.goalKey('Ana', 'Agachamento');
    await store.writeGoal(key, { minReps: 6, maxReps: 10, increment: 5 });
    expect((await store.readGoals())[key]).toEqual({ minReps: 6, maxReps: 10, increment: 5 });
  });
});
