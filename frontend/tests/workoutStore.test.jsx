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

    const saved = await store.saveWorkout({ date: '2026-12-01', athlete: 'Ana', workoutName: 'Leg A', totalSets: 1, totalLoad: 100, exercises: [] });
    expect(await store.readDraft()).toBeNull();

    const page = await store.listWorkouts(1, 10);
    expect(page.total).toBe(1);
    expect(page.data[0].workoutName).toBe('Leg A');
    expect(page.data[0].id).toBe(saved.id);

    await Promise.all([
      store.writePostWorkout(current => ({ ...current, days: 14 })),
      store.writePostWorkout(current => ({ ...current, goals: [{ anchorId: saved.id, target: 10 }] })),
    ]);
    vi.resetModules();
    const reopenedStore = await import('../src/data/workoutStore.js');
    expect(await reopenedStore.readPostWorkout()).toEqual({
      days: 14, goals: [{ anchorId: saved.id, target: 10 }],
    });

    await store.saveLibraryEntry({ kind: 'method', name: 'Cluster Set' });
    await expect(store.saveLibraryEntry({ kind: 'method', name: ' cluster  set ' })).rejects.toMatchObject({ status: 409 });

    const key = store.goalKey('Ana', 'Agachamento');
    await store.writeGoal(key, { minReps: 6, maxReps: 10, increment: 5 });
    expect((await store.readGoals())[key]).toEqual({ minReps: 6, maxReps: 10, increment: 5 });
  });

  it('invalidates cached journal and reloads draft mutated natively by Android widgets', async () => {
    let savedString = JSON.stringify({
      workouts: [],
      draft: { workoutName: 'Push A', exercises: [{ name: 'Supino', sets: [{ label: '1', rep: '10', load: '60' }] }] },
    });
    const listeners = new Map();
    const storageMock = {
      read: vi.fn(async () => ({ value: savedString })),
      save: vi.fn(async ({ value }) => { savedString = value; }),
      addListener: vi.fn(async (event, cb) => {
        listeners.set(event, cb);
        return { remove: vi.fn() };
      }),
    };
    const widgetMock = {
      getStatus: vi.fn(async () => ({ lockScreenEnabled: true, notificationsAllowed: true, canScheduleExactAlarms: true })),
      consumePendingAction: vi.fn(async () => ({ action: 'open_draft' })),
    };
    vi.doMock('@capacitor/core', () => ({
      Capacitor: { getPlatform: () => 'android' },
      registerPlugin: name => (name === 'WorkoutWidget' ? widgetMock : storageMock),
    }));

    const store = await import('../src/data/workoutStore.js');
    expect((await store.readDraft()).exercises[0].sets[0].rep).toBe('10');

    // Simula alteração nativa pelo widget/tela de bloqueio diretamente no SharedPreferences
    savedString = JSON.stringify({
      workouts: [],
      draft: { workoutName: 'Push A', exercises: [{ name: 'Supino', sets: [{ label: '1', rep: '12', load: '62.5', completed: true }] }] },
    });

    const onChange = vi.fn();
    const unsubscribe = store.subscribeNativeJournal(onChange);
    listeners.get('journalUpdated')?.({ revision: 1 });
    expect(onChange).toHaveBeenCalledTimes(1);

    const fresh = await store.readFreshDraft();
    expect(fresh.exercises[0].sets[0]).toMatchObject({ rep: '12', load: '62.5', completed: true });
    expect(await store.consumeWidgetAction()).toBe('open_draft');
    expect((await store.getWidgetStatus()).lockScreenEnabled).toBe(true);
    unsubscribe();
  });
});
