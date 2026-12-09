package br.com.bodyup.diario;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONObject;

public final class WorkoutJournalStore {
    private static final String CAPACITOR_PREFS = "CapacitorStorage";
    private static final String JOURNAL_KEY = "body-up.journal";

    private static final String WIDGET_PREFS = "BodyUpWidgetPrefs";
    private static final String KEY_FOCUS_EXERCISE = "focus_exercise_index";
    private static final String KEY_FOCUS_SET = "focus_set_index";
    private static final String KEY_LOAD_STEP = "load_step_override";
    private static final String KEY_PENDING_ADVANCE = "pending_advance_after_rest";
    private static final String KEY_COMPLETED_EXERCISE = "completed_exercise_index";
    private static final String KEY_COMPLETED_SET = "completed_set_index";
    private static final String KEY_LOCK_SCREEN_ENABLED = "lock_screen_enabled";
    private static final String KEY_REVISION = "native_revision";
    private static final String KEY_LAST_ALERTED_ENDS_AT = "last_alerted_timer_ends_at";

    private static final Object LOCK = new Object();

    private WorkoutJournalStore() {}

    public interface DraftMutation {
        WorkoutDraftEngine.MutationResult apply(
                JSONObject journal,
                WorkoutDraftEngine.FocusState focus,
                long nowMs);
    }

    public static final class MutationOutcome {
        public final WorkoutDraftEngine.WidgetSnapshot snapshot;
        public final boolean journalChanged;
        public final long revision;

        public MutationOutcome(WorkoutDraftEngine.WidgetSnapshot snapshot, boolean journalChanged, long revision) {
            this.snapshot = snapshot;
            this.journalChanged = journalChanged;
            this.revision = revision;
        }
    }

    private static SharedPreferences capacitorPrefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(CAPACITOR_PREFS, Context.MODE_PRIVATE);
    }

    private static SharedPreferences widgetPrefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);
    }

    public static String readJournalRaw(Context context) {
        synchronized (LOCK) {
            return capacitorPrefs(context).getString(JOURNAL_KEY, null);
        }
    }

    public static boolean writeJournalRaw(Context context, String rawJson) {
        synchronized (LOCK) {
            if (rawJson == null) return false;
            boolean ok = capacitorPrefs(context).edit().putString(JOURNAL_KEY, rawJson).commit();
            if (ok) {
                JSONObject parsed = WorkoutDraftEngine.parseJournal(rawJson);
                if (parsed.optJSONObject("draft") == null) {
                    clearFocusStateLocked(context);
                }
            }
            return ok;
        }
    }

    public static WorkoutDraftEngine.FocusState readFocusState(Context context) {
        synchronized (LOCK) {
            return readFocusStateLocked(context);
        }
    }

    private static WorkoutDraftEngine.FocusState readFocusStateLocked(Context context) {
        SharedPreferences prefs = widgetPrefs(context);
        int exIdx = prefs.getInt(KEY_FOCUS_EXERCISE, -1);
        int setIdx = prefs.getInt(KEY_FOCUS_SET, -1);
        double step = Double.longBitsToDouble(prefs.getLong(KEY_LOAD_STEP, Double.doubleToRawLongBits(0.0)));
        if (Double.isNaN(step) || Double.isInfinite(step) || step < 0.0) {
            step = 0.0;
        }
        boolean pendingAdvance = prefs.getBoolean(KEY_PENDING_ADVANCE, false);
        int compEx = prefs.getInt(KEY_COMPLETED_EXERCISE, -1);
        int compSet = prefs.getInt(KEY_COMPLETED_SET, -1);
        return new WorkoutDraftEngine.FocusState(exIdx, setIdx, step, pendingAdvance, compEx, compSet);
    }

    private static void saveFocusStateLocked(Context context, WorkoutDraftEngine.FocusState focus) {
        WorkoutDraftEngine.FocusState safe = focus != null ? focus : WorkoutDraftEngine.FocusState.empty();
        widgetPrefs(context).edit()
                .putInt(KEY_FOCUS_EXERCISE, safe.exerciseIndex)
                .putInt(KEY_FOCUS_SET, safe.setIndex)
                .putLong(KEY_LOAD_STEP, Double.doubleToRawLongBits(safe.loadStepOverride))
                .putBoolean(KEY_PENDING_ADVANCE, safe.pendingAdvanceAfterRest)
                .putInt(KEY_COMPLETED_EXERCISE, safe.completedExerciseIndex)
                .putInt(KEY_COMPLETED_SET, safe.completedSetIndex)
                .commit();
    }

    private static void clearFocusStateLocked(Context context) {
        SharedPreferences prefs = widgetPrefs(context);
        double preservedStep = Double.longBitsToDouble(prefs.getLong(KEY_LOAD_STEP, Double.doubleToRawLongBits(0.0)));
        prefs.edit()
                .putInt(KEY_FOCUS_EXERCISE, -1)
                .putInt(KEY_FOCUS_SET, -1)
                .putLong(KEY_LOAD_STEP, Double.doubleToRawLongBits(preservedStep))
                .putBoolean(KEY_PENDING_ADVANCE, false)
                .putInt(KEY_COMPLETED_EXERCISE, -1)
                .putInt(KEY_COMPLETED_SET, -1)
                .putLong(KEY_LAST_ALERTED_ENDS_AT, 0L)
                .commit();
    }

    public static WorkoutDraftEngine.WidgetSnapshot readSnapshot(Context context, long nowMs, String statusMessage) {
        synchronized (LOCK) {
            JSONObject journal = WorkoutDraftEngine.parseJournal(capacitorPrefs(context).getString(JOURNAL_KEY, null));
            WorkoutDraftEngine.FocusState focus = readFocusStateLocked(context);
            WorkoutDraftEngine.WidgetSnapshot snapshot = WorkoutDraftEngine.buildSnapshot(journal, focus, nowMs, statusMessage);
            if (snapshot.focusAutoAdvanced) {
                saveFocusStateLocked(context, snapshot.resolvedFocus);
            }
            return snapshot;
        }
    }

    public static MutationOutcome mutate(Context context, long nowMs, DraftMutation mutation) {
        synchronized (LOCK) {
            JSONObject journal = WorkoutDraftEngine.parseJournal(capacitorPrefs(context).getString(JOURNAL_KEY, null));
            WorkoutDraftEngine.FocusState focus = readFocusStateLocked(context);
            WorkoutDraftEngine.MutationResult result = mutation.apply(journal, focus, nowMs);
            long revision = widgetPrefs(context).getLong(KEY_REVISION, 0L);

            if (result.journalChanged) {
                capacitorPrefs(context).edit().putString(JOURNAL_KEY, result.journal.toString()).commit();
                revision += 1L;
                widgetPrefs(context).edit().putLong(KEY_REVISION, revision).commit();
            }
            if (result.focusChanged) {
                saveFocusStateLocked(context, result.focusState);
            }

            WorkoutDraftEngine.WidgetSnapshot snapshot = WorkoutDraftEngine.buildSnapshot(
                    result.journal,
                    result.focusState,
                    nowMs,
                    result.statusMessage);
            if (snapshot.focusAutoAdvanced) {
                saveFocusStateLocked(context, snapshot.resolvedFocus);
            }
            return new MutationOutcome(snapshot, result.journalChanged, revision);
        }
    }

    public static boolean isLockScreenEnabled(Context context) {
        synchronized (LOCK) {
            return widgetPrefs(context).getBoolean(KEY_LOCK_SCREEN_ENABLED, true);
        }
    }

    public static void setLockScreenEnabled(Context context, boolean enabled) {
        synchronized (LOCK) {
            widgetPrefs(context).edit().putBoolean(KEY_LOCK_SCREEN_ENABLED, enabled).commit();
        }
    }

    public static boolean markRestAlertSentIfNeeded(Context context, long endsAtMs) {
        if (endsAtMs <= 0L) return false;
        synchronized (LOCK) {
            SharedPreferences prefs = widgetPrefs(context);
            long lastAlerted = prefs.getLong(KEY_LAST_ALERTED_ENDS_AT, 0L);
            if (lastAlerted == endsAtMs) {
                return false;
            }
            prefs.edit().putLong(KEY_LAST_ALERTED_ENDS_AT, endsAtMs).commit();
            return true;
        }
    }

    public static long getRevision(Context context) {
        synchronized (LOCK) {
            return widgetPrefs(context).getLong(KEY_REVISION, 0L);
        }
    }
}
