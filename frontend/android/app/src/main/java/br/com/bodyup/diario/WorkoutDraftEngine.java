package br.com.bodyup.diario;

import java.math.BigDecimal;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class WorkoutDraftEngine {
    public static final double[] LOAD_STEP_OPTIONS = { 0.5, 1.0, 2.5, 5.0 };
    public static final double DEFAULT_LOAD_STEP = 2.5;
    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private WorkoutDraftEngine() {}

    public enum TimerState {
        NONE,
        RUNNING,
        PAUSED,
        FINISHED
    }

    public static final class FocusState {
        public final int exerciseIndex;
        public final int setIndex;
        public final double loadStepOverride;
        public final boolean pendingAdvanceAfterRest;
        public final int completedExerciseIndex;
        public final int completedSetIndex;

        public FocusState(
                int exerciseIndex,
                int setIndex,
                double loadStepOverride,
                boolean pendingAdvanceAfterRest,
                int completedExerciseIndex,
                int completedSetIndex) {
            this.exerciseIndex = exerciseIndex;
            this.setIndex = setIndex;
            this.loadStepOverride = loadStepOverride;
            this.pendingAdvanceAfterRest = pendingAdvanceAfterRest;
            this.completedExerciseIndex = completedExerciseIndex;
            this.completedSetIndex = completedSetIndex;
        }

        public static FocusState empty() {
            return new FocusState(-1, -1, 0.0, false, -1, -1);
        }

        public FocusState withFocus(int nextExerciseIndex, int nextSetIndex) {
            return new FocusState(
                    nextExerciseIndex,
                    nextSetIndex,
                    loadStepOverride,
                    false,
                    -1,
                    -1);
        }

        public FocusState withFocusPreservingPending(int nextExerciseIndex, int nextSetIndex) {
            return new FocusState(
                    nextExerciseIndex,
                    nextSetIndex,
                    loadStepOverride,
                    pendingAdvanceAfterRest,
                    completedExerciseIndex,
                    completedSetIndex);
        }

        public FocusState withLoadStepOverride(double step) {
            return new FocusState(
                    exerciseIndex,
                    setIndex,
                    step,
                    pendingAdvanceAfterRest,
                    completedExerciseIndex,
                    completedSetIndex);
        }

        public FocusState withPendingAdvance(int completedEx, int completedSet) {
            return new FocusState(
                    completedEx,
                    completedSet,
                    loadStepOverride,
                    true,
                    completedEx,
                    completedSet);
        }

        public FocusState clearPendingAdvance() {
            return new FocusState(
                    exerciseIndex,
                    setIndex,
                    loadStepOverride,
                    false,
                    -1,
                    -1);
        }
    }

    public static final class WidgetSnapshot {
        public final boolean hasActiveDraft;
        public final String workoutName;
        public final String exerciseName;
        public final int exerciseIndex;
        public final int exerciseCount;
        public final int setIndex;
        public final int setCount;
        public final String setLabel;
        public final String repRaw;
        public final String repDisplay;
        public final String loadRaw;
        public final String loadDisplay;
        public final boolean warmup;
        public final boolean hasDrops;
        public final int dropCount;
        public final boolean completed;
        public final boolean canDecreaseReps;
        public final boolean canDecreaseLoad;
        public final boolean canCompleteSet;
        public final boolean canGoPrev;
        public final boolean canGoNext;
        public final double effectiveLoadStep;
        public final String loadStepDisplay;
        public final TimerState timerState;
        public final int timerSeconds;
        public final long timerEndsAtMs;
        public final long timerRemainingMs;
        public final int completedWorkingSets;
        public final int totalWorkingSets;
        public final String statusMessage;
        public final boolean hasLatestWorkout;
        public final String latestWorkoutName;
        public final String latestWorkoutDate;
        public final int latestTotalSets;
        public final FocusState resolvedFocus;
        public final boolean focusAutoAdvanced;

        public WidgetSnapshot(
                boolean hasActiveDraft,
                String workoutName,
                String exerciseName,
                int exerciseIndex,
                int exerciseCount,
                int setIndex,
                int setCount,
                String setLabel,
                String repRaw,
                String repDisplay,
                String loadRaw,
                String loadDisplay,
                boolean warmup,
                boolean hasDrops,
                int dropCount,
                boolean completed,
                boolean canDecreaseReps,
                boolean canDecreaseLoad,
                boolean canCompleteSet,
                boolean canGoPrev,
                boolean canGoNext,
                double effectiveLoadStep,
                String loadStepDisplay,
                TimerState timerState,
                int timerSeconds,
                long timerEndsAtMs,
                long timerRemainingMs,
                int completedWorkingSets,
                int totalWorkingSets,
                String statusMessage,
                boolean hasLatestWorkout,
                String latestWorkoutName,
                String latestWorkoutDate,
                int latestTotalSets,
                FocusState resolvedFocus,
                boolean focusAutoAdvanced) {
            this.hasActiveDraft = hasActiveDraft;
            this.workoutName = workoutName;
            this.exerciseName = exerciseName;
            this.exerciseIndex = exerciseIndex;
            this.exerciseCount = exerciseCount;
            this.setIndex = setIndex;
            this.setCount = setCount;
            this.setLabel = setLabel;
            this.repRaw = repRaw;
            this.repDisplay = repDisplay;
            this.loadRaw = loadRaw;
            this.loadDisplay = loadDisplay;
            this.warmup = warmup;
            this.hasDrops = hasDrops;
            this.dropCount = dropCount;
            this.completed = completed;
            this.canDecreaseReps = canDecreaseReps;
            this.canDecreaseLoad = canDecreaseLoad;
            this.canCompleteSet = canCompleteSet;
            this.canGoPrev = canGoPrev;
            this.canGoNext = canGoNext;
            this.effectiveLoadStep = effectiveLoadStep;
            this.loadStepDisplay = loadStepDisplay;
            this.timerState = timerState;
            this.timerSeconds = timerSeconds;
            this.timerEndsAtMs = timerEndsAtMs;
            this.timerRemainingMs = timerRemainingMs;
            this.completedWorkingSets = completedWorkingSets;
            this.totalWorkingSets = totalWorkingSets;
            this.statusMessage = statusMessage;
            this.hasLatestWorkout = hasLatestWorkout;
            this.latestWorkoutName = latestWorkoutName;
            this.latestWorkoutDate = latestWorkoutDate;
            this.latestTotalSets = latestTotalSets;
            this.resolvedFocus = resolvedFocus;
            this.focusAutoAdvanced = focusAutoAdvanced;
        }
    }

    public static final class MutationResult {
        public final JSONObject journal;
        public final FocusState focusState;
        public final boolean journalChanged;
        public final boolean focusChanged;
        public final String statusMessage;

        public MutationResult(
                JSONObject journal,
                FocusState focusState,
                boolean journalChanged,
                boolean focusChanged,
                String statusMessage) {
            this.journal = journal;
            this.focusState = focusState;
            this.journalChanged = journalChanged;
            this.focusChanged = focusChanged;
            this.statusMessage = statusMessage;
        }
    }

    public static JSONObject parseJournal(String raw) {
        if (raw == null || raw.trim().isEmpty()) {
            JSONObject empty = new JSONObject();
            try {
                empty.put("workouts", new JSONArray());
                empty.put("draft", JSONObject.NULL);
            } catch (JSONException ignored) {
            }
            return empty;
        }
        try {
            return new JSONObject(raw);
        } catch (JSONException ignored) {
            JSONObject empty = new JSONObject();
            try {
                empty.put("workouts", new JSONArray());
                empty.put("draft", JSONObject.NULL);
            } catch (JSONException ignoredAgain) {
            }
            return empty;
        }
    }

    public static String nameKey(String raw) {
        if (raw == null) return "";
        return raw.trim().replaceAll("\\s+", " ").toLowerCase(PT_BR);
    }

    public static String goalKey(String athlete, String exerciseName) {
        JSONArray array = new JSONArray();
        array.put(nameKey(athlete));
        array.put(nameKey(exerciseName));
        return array.toString();
    }

    public static double roundLoad(double value) {
        return Math.round(value * 1000.0) / 1000.0;
    }

    public static String formatJsonDecimal(double value) {
        double rounded = roundLoad(value);
        if (Math.abs(rounded) < 1e-9) {
            return "0";
        }
        return BigDecimal.valueOf(rounded).stripTrailingZeros().toPlainString();
    }

    public static String formatDisplayNumber(double value) {
        return formatJsonDecimal(value).replace('.', ',');
    }

    public static String formatTime(int totalSeconds) {
        int safe = Math.max(0, totalSeconds);
        int minutes = safe / 60;
        int seconds = safe % 60;
        return String.format(Locale.US, "%d:%02d", minutes, seconds);
    }

    public static double nextLoadStep(double currentStep) {
        for (int i = 0; i < LOAD_STEP_OPTIONS.length; i++) {
            if (Math.abs(LOAD_STEP_OPTIONS[i] - currentStep) < 1e-6) {
                return LOAD_STEP_OPTIONS[(i + 1) % LOAD_STEP_OPTIONS.length];
            }
        }
        for (double option : LOAD_STEP_OPTIONS) {
            if (option > currentStep + 1e-6) {
                return option;
            }
        }
        return LOAD_STEP_OPTIONS[0];
    }

    public static double resolveEffectiveLoadStep(JSONObject journal, JSONObject draft, JSONObject exercise, FocusState focus) {
        if (focus != null && focus.loadStepOverride > 0.0) {
            return roundLoad(focus.loadStepOverride);
        }
        if (journal != null && draft != null && exercise != null) {
            JSONObject goals = journal.optJSONObject("goals");
            if (goals != null) {
                String key = goalKey(draft.optString("athlete", ""), exercise.optString("name", ""));
                JSONObject goal = goals.optJSONObject(key);
                if (goal != null) {
                    double increment = goal.optDouble("increment", 0.0);
                    if (!Double.isNaN(increment) && !Double.isInfinite(increment) && increment > 0.0) {
                        return roundLoad(increment);
                    }
                }
            }
        }
        return DEFAULT_LOAD_STEP;
    }

    public static int suggestedRestSeconds(JSONObject currentSet, JSONObject previousSameTypeSet) {
        if (currentSet == null) return 120;
        if (currentSet.optBoolean("warmup", false)) {
            return 30;
        }
        if (previousSameTypeSet != null) {
            Double currentLoad = parseDoubleOrNull(readRawString(currentSet, "load"));
            Double previousLoad = parseDoubleOrNull(readRawString(previousSameTypeSet, "load"));
            Double currentRep = parseDoubleOrNull(readRawString(currentSet, "rep"));
            Double previousRep = parseDoubleOrNull(readRawString(previousSameTypeSet, "rep"));
            double curLoadVal = currentLoad == null ? 0.0 : currentLoad;
            double prevLoadVal = previousLoad == null ? 0.0 : previousLoad;
            if (Math.abs(curLoadVal - prevLoadVal) < 1e-6
                    && previousRep != null && previousRep > 0.0
                    && currentRep != null && currentRep <= previousRep * 0.8 + 1e-9) {
                return 180;
            }
        }
        if (currentSet.isNull("effort") || readRawString(currentSet, "effort").isEmpty()) {
            return 120;
        }
        double effort = currentSet.optDouble("effort", Double.NaN);
        if (Double.isNaN(effort)) return 120;
        if (effort >= 8.0) return 180;
        if (effort >= 6.0) return 120;
        return 90;
    }

    public static WidgetSnapshot buildSnapshot(JSONObject journal, FocusState incomingFocus, long nowMs, String statusMessage) {
        JSONObject safeJournal = journal != null ? journal : parseJournal(null);
        JSONArray workouts = safeJournal.optJSONArray("workouts");
        boolean hasLatest = false;
        String latestName = "";
        String latestDate = "";
        int latestTotalSets = 0;
        if (workouts != null && workouts.length() > 0) {
            JSONObject latest = workouts.optJSONObject(0);
            if (latest != null) {
                hasLatest = true;
                latestName = latest.optString("workoutName", "").trim();
                latestDate = latest.optString("date", "").trim();
                latestTotalSets = latest.optInt("totalSets", 0);
            }
        }

        JSONObject draft = safeJournal.optJSONObject("draft");
        JSONArray exercises = draft != null ? draft.optJSONArray("exercises") : null;
        if (draft == null || exercises == null || countTotalSets(exercises) == 0) {
            return new WidgetSnapshot(
                    false, "", "", -1, 0, -1, 0, "", "", "—", "", "0 kg",
                    false, false, 0, false, false, false, false, false, false,
                    DEFAULT_LOAD_STEP, formatDisplayNumber(DEFAULT_LOAD_STEP),
                    TimerState.NONE, 0, 0L, 0L, 0, 0, statusMessage == null ? "" : statusMessage,
                    hasLatest, latestName, latestDate, latestTotalSets, FocusState.empty(), false);
        }

        TimerInfo timerInfo = inspectTimer(draft.optJSONObject("timer"), nowMs);
        FocusState focus = incomingFocus != null ? incomingFocus : FocusState.empty();
        boolean autoAdvanced = false;
        if (focus.pendingAdvanceAfterRest && (timerInfo.state == TimerState.FINISHED || timerInfo.state == TimerState.NONE)) {
            int[] nextPos = findNextPendingSet(exercises, focus.completedExerciseIndex, focus.completedSetIndex);
            if (nextPos != null) {
                focus = focus.withFocus(nextPos[0], nextPos[1]);
                autoAdvanced = true;
            } else {
                focus = focus.clearPendingAdvance();
                autoAdvanced = true;
            }
        }

        int[] resolvedPos = resolvePosition(exercises, focus.exerciseIndex, focus.setIndex);
        int exIdx = resolvedPos[0];
        int setIdx = resolvedPos[1];
        FocusState resolvedFocus = new FocusState(
                exIdx,
                setIdx,
                focus.loadStepOverride,
                focus.pendingAdvanceAfterRest,
                focus.completedExerciseIndex,
                focus.completedSetIndex);

        JSONObject exercise = exercises.optJSONObject(exIdx);
        JSONArray sets = exercise.optJSONArray("sets");
        JSONObject set = sets.optJSONObject(setIdx);

        String workoutName = draft.optString("workoutName", "").trim();
        if (workoutName.isEmpty()) workoutName = "Treino em andamento";
        String exerciseName = exercise.optString("name", "").trim();
        if (exerciseName.isEmpty()) exerciseName = "Exercício " + (exIdx + 1);

        String setLabel = set.optString("label", String.valueOf(setIdx + 1)).trim();
        if (setLabel.isEmpty()) setLabel = String.valueOf(setIdx + 1);

        String repRaw = readRawString(set, "rep");
        String loadRaw = readRawString(set, "load");
        boolean warmup = set.optBoolean("warmup", false);
        JSONArray drops = set.optJSONArray("drops");
        int dropCount = drops == null ? 0 : drops.length();
        boolean hasDrops = dropCount > 0;
        boolean completed = set.optBoolean("completed", false);

        int minReps = resolveMinimumReps(set);
        int currentRepInt = parseIntOrDefault(repRaw, 0);
        boolean canDecreaseReps = currentRepInt > minReps;
        double currentLoadVal = parseDoubleOrDefault(loadRaw, 0.0);
        boolean canDecreaseLoad = currentLoadVal > 0.0;
        boolean canCompleteSet = !repRaw.isEmpty();

        String repDisplay = repRaw.isEmpty() ? "—" : repRaw;
        String loadDisplay = loadRaw.isEmpty() ? "0 kg" : formatDisplayNumber(currentLoadVal) + " kg";

        double effectiveStep = resolveEffectiveLoadStep(safeJournal, draft, exercise, resolvedFocus);
        String loadStepDisplay = formatDisplayNumber(effectiveStep);

        boolean canGoPrev = findAdjacentSet(exercises, exIdx, setIdx, -1) != null;
        boolean canGoNext = findAdjacentSet(exercises, exIdx, setIdx, 1) != null;

        int[] workingCounts = countWorkingSets(exercises);

        return new WidgetSnapshot(
                true,
                workoutName,
                exerciseName,
                exIdx,
                exercises.length(),
                setIdx,
                sets.length(),
                setLabel,
                repRaw,
                repDisplay,
                loadRaw,
                loadDisplay,
                warmup,
                hasDrops,
                dropCount,
                completed,
                canDecreaseReps,
                canDecreaseLoad,
                canCompleteSet,
                canGoPrev,
                canGoNext,
                effectiveStep,
                loadStepDisplay,
                timerInfo.state,
                timerInfo.seconds,
                timerInfo.endsAtMs,
                timerInfo.remainingMs,
                workingCounts[0],
                workingCounts[1],
                statusMessage == null ? "" : statusMessage,
                hasLatest,
                latestName,
                latestDate,
                latestTotalSets,
                resolvedFocus,
                autoAdvanced);
    }

    public static MutationResult stepReps(JSONObject journal, FocusState focus, int delta, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        JSONArray exercises = draft != null ? draft.optJSONArray("exercises") : null;
        if (draft == null || exercises == null || countTotalSets(exercises) == 0) {
            return new MutationResult(journal, focus, false, false, "");
        }
        FocusState reconciled = reconcileExpiredFocus(exercises, draft.optJSONObject("timer"), focus, nowMs);
        int[] pos = resolvePosition(exercises, reconciled.exerciseIndex, reconciled.setIndex);
        JSONObject set = exercises.optJSONObject(pos[0]).optJSONArray("sets").optJSONObject(pos[1]);

        int current = parseIntOrDefault(readRawString(set, "rep"), 0);
        int minReps = resolveMinimumReps(set);
        int next = current + delta;
        if (next < minReps) {
            return new MutationResult(journal, reconciled.withFocusPreservingPending(pos[0], pos[1]), false, false, "");
        }
        try {
            set.put("rep", String.valueOf(next));
        } catch (JSONException ignored) {
        }
        FocusState nextFocus = new FocusState(
                pos[0], pos[1], reconciled.loadStepOverride,
                reconciled.pendingAdvanceAfterRest, reconciled.completedExerciseIndex, reconciled.completedSetIndex);
        return new MutationResult(journal, nextFocus, true, nextFocus.exerciseIndex != focus.exerciseIndex || nextFocus.setIndex != focus.setIndex, "");
    }

    public static MutationResult stepLoad(JSONObject journal, FocusState focus, int direction, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        JSONArray exercises = draft != null ? draft.optJSONArray("exercises") : null;
        if (draft == null || exercises == null || countTotalSets(exercises) == 0) {
            return new MutationResult(journal, focus, false, false, "");
        }
        FocusState reconciled = reconcileExpiredFocus(exercises, draft.optJSONObject("timer"), focus, nowMs);
        int[] pos = resolvePosition(exercises, reconciled.exerciseIndex, reconciled.setIndex);
        JSONObject exercise = exercises.optJSONObject(pos[0]);
        JSONObject set = exercise.optJSONArray("sets").optJSONObject(pos[1]);

        double step = resolveEffectiveLoadStep(journal, draft, exercise, reconciled);
        double current = parseDoubleOrDefault(readRawString(set, "load"), 0.0);
        double next = roundLoad(current + (direction * step));
        if (direction < 0 && next < 0.0) {
            next = 0.0;
        }
        String formatted = formatJsonDecimal(next);
        String previousRaw = readRawString(set, "load");
        boolean changed = !formatted.equals(previousRaw);
        try {
            set.put("load", formatted);
        } catch (JSONException ignored) {
        }
        FocusState nextFocus = new FocusState(
                pos[0], pos[1], reconciled.loadStepOverride,
                reconciled.pendingAdvanceAfterRest, reconciled.completedExerciseIndex, reconciled.completedSetIndex);
        return new MutationResult(journal, nextFocus, changed, nextFocus.exerciseIndex != focus.exerciseIndex || nextFocus.setIndex != focus.setIndex, "");
    }

    public static MutationResult cycleLoadStep(JSONObject journal, FocusState focus, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        JSONArray exercises = draft != null ? draft.optJSONArray("exercises") : null;
        if (draft == null || exercises == null || countTotalSets(exercises) == 0) {
            double nextStep = nextLoadStep(focus != null && focus.loadStepOverride > 0 ? focus.loadStepOverride : DEFAULT_LOAD_STEP);
            FocusState updated = (focus != null ? focus : FocusState.empty()).withLoadStepOverride(nextStep);
            return new MutationResult(journal, updated, false, true, "");
        }
        FocusState reconciled = reconcileExpiredFocus(exercises, draft.optJSONObject("timer"), focus, nowMs);
        int[] pos = resolvePosition(exercises, reconciled.exerciseIndex, reconciled.setIndex);
        JSONObject exercise = exercises.optJSONObject(pos[0]);
        double current = resolveEffectiveLoadStep(journal, draft, exercise, reconciled);
        double next = nextLoadStep(current);
        FocusState updated = new FocusState(
                pos[0], pos[1], next,
                reconciled.pendingAdvanceAfterRest, reconciled.completedExerciseIndex, reconciled.completedSetIndex);
        return new MutationResult(journal, updated, false, true, "");
    }

    public static MutationResult navigateSet(JSONObject journal, FocusState focus, int direction, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        JSONArray exercises = draft != null ? draft.optJSONArray("exercises") : null;
        if (draft == null || exercises == null || countTotalSets(exercises) == 0) {
            return new MutationResult(journal, focus, false, false, "");
        }
        FocusState reconciled = reconcileExpiredFocus(exercises, draft.optJSONObject("timer"), focus, nowMs);
        int[] current = resolvePosition(exercises, reconciled.exerciseIndex, reconciled.setIndex);
        int[] adjacent = findAdjacentSet(exercises, current[0], current[1], direction);
        if (adjacent == null) {
            return new MutationResult(journal, reconciled, false, false, "");
        }
        return new MutationResult(journal, reconciled.withFocus(adjacent[0], adjacent[1]), false, true, "");
    }

    public static MutationResult completeFocusedSet(JSONObject journal, FocusState focus, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        JSONArray exercises = draft != null ? draft.optJSONArray("exercises") : null;
        if (draft == null || exercises == null || countTotalSets(exercises) == 0) {
            return new MutationResult(journal, focus, false, false, "");
        }
        FocusState reconciled = reconcileExpiredFocus(exercises, draft.optJSONObject("timer"), focus, nowMs);
        int[] pos = resolvePosition(exercises, reconciled.exerciseIndex, reconciled.setIndex);
        JSONObject exercise = exercises.optJSONObject(pos[0]);
        JSONArray sets = exercise.optJSONArray("sets");
        JSONObject set = sets.optJSONObject(pos[1]);

        String repRaw = readRawString(set, "rep");
        if (repRaw.isEmpty()) {
            return new MutationResult(journal, reconciled, false, false, "Defina as reps");
        }

        boolean wasWarmup = set.optBoolean("warmup", false);
        JSONObject previousSameType = null;
        for (int i = pos[1] - 1; i >= 0; i--) {
            JSONObject earlier = sets.optJSONObject(i);
            if (earlier != null && earlier.optBoolean("completed", false)
                    && earlier.optBoolean("warmup", false) == wasWarmup) {
                previousSameType = earlier;
                break;
            }
        }

        int restSeconds = suggestedRestSeconds(set, previousSameType);
        try {
            set.put("completed", true);
            JSONObject timer = new JSONObject();
            timer.put("seconds", restSeconds);
            timer.put("endsAt", nowMs + restSeconds * 1000L);
            draft.put("timer", timer);
        } catch (JSONException ignored) {
        }

        // Permanece na série recém-concluída e marca para avançar automaticamente ao fim do descanso
        FocusState nextFocus = reconciled.withPendingAdvance(pos[0], pos[1]);
        return new MutationResult(journal, nextFocus, true, true, "");
    }

    public static MutationResult addRestSeconds(JSONObject journal, FocusState focus, int deltaSeconds, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        if (draft == null) {
            return new MutationResult(journal, focus, false, false, "");
        }
        JSONObject timer = draft.optJSONObject("timer");
        TimerInfo info = inspectTimer(timer, nowMs);
        try {
            JSONObject nextTimer = new JSONObject();
            if (info.state == TimerState.PAUSED) {
                int nextSeconds = Math.max(1, info.seconds + deltaSeconds);
                nextTimer.put("seconds", nextSeconds);
                nextTimer.put("endsAt", JSONObject.NULL);
            } else if (info.state == TimerState.RUNNING) {
                int remainingSeconds = (int) Math.max(0, Math.ceil(info.remainingMs / 1000.0));
                int nextSeconds = Math.max(1, remainingSeconds + deltaSeconds);
                nextTimer.put("seconds", nextSeconds);
                nextTimer.put("endsAt", nowMs + nextSeconds * 1000L);
            } else {
                int nextSeconds = Math.max(1, deltaSeconds);
                nextTimer.put("seconds", nextSeconds);
                nextTimer.put("endsAt", nowMs + nextSeconds * 1000L);
            }
            draft.put("timer", nextTimer);
        } catch (JSONException ignored) {
        }
        return new MutationResult(journal, focus, true, false, "");
    }

    public static MutationResult togglePauseRest(JSONObject journal, FocusState focus, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        if (draft == null) {
            return new MutationResult(journal, focus, false, false, "");
        }
        JSONObject timer = draft.optJSONObject("timer");
        TimerInfo info = inspectTimer(timer, nowMs);
        if (info.state == TimerState.RUNNING) {
            int remainingSeconds = (int) Math.max(0, Math.ceil(info.remainingMs / 1000.0));
            try {
                JSONObject nextTimer = new JSONObject();
                nextTimer.put("seconds", remainingSeconds);
                nextTimer.put("endsAt", JSONObject.NULL);
                draft.put("timer", nextTimer);
            } catch (JSONException ignored) {
            }
            return new MutationResult(journal, focus, true, false, "");
        }
        if (info.state == TimerState.PAUSED && info.seconds > 0) {
            try {
                JSONObject nextTimer = new JSONObject();
                nextTimer.put("seconds", info.seconds);
                nextTimer.put("endsAt", nowMs + info.seconds * 1000L);
                draft.put("timer", nextTimer);
            } catch (JSONException ignored) {
            }
            return new MutationResult(journal, focus, true, false, "");
        }
        return new MutationResult(journal, focus, false, false, "");
    }

    public static MutationResult skipOrCloseRest(JSONObject journal, FocusState focus, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        if (draft == null) {
            return new MutationResult(journal, focus, false, false, "");
        }
        boolean hadTimer = !draft.isNull("timer");
        try {
            draft.put("timer", JSONObject.NULL);
        } catch (JSONException ignored) {
        }

        FocusState nextFocus = focus;
        boolean focusChanged = false;
        JSONArray exercises = draft.optJSONArray("exercises");
        if (exercises != null && focus != null && focus.pendingAdvanceAfterRest) {
            int[] nextPos = findNextPendingSet(exercises, focus.completedExerciseIndex, focus.completedSetIndex);
            if (nextPos != null) {
                nextFocus = focus.withFocus(nextPos[0], nextPos[1]);
                focusChanged = true;
            } else {
                nextFocus = focus.clearPendingAdvance();
                focusChanged = true;
            }
        }
        return new MutationResult(journal, nextFocus, hadTimer, focusChanged, "");
    }

    public static MutationResult onRestTimerFinished(JSONObject journal, FocusState focus, long nowMs) {
        JSONObject draft = journal.optJSONObject("draft");
        JSONArray exercises = draft != null ? draft.optJSONArray("exercises") : null;
        if (draft == null || exercises == null || countTotalSets(exercises) == 0) {
            return new MutationResult(journal, focus, false, false, "");
        }
        TimerInfo info = inspectTimer(draft.optJSONObject("timer"), nowMs);
        if (info.state != TimerState.FINISHED && info.state != TimerState.NONE) {
            return new MutationResult(journal, focus, false, false, "");
        }
        if (focus != null && focus.pendingAdvanceAfterRest) {
            int[] nextPos = findNextPendingSet(exercises, focus.completedExerciseIndex, focus.completedSetIndex);
            if (nextPos != null) {
                return new MutationResult(journal, focus.withFocus(nextPos[0], nextPos[1]), false, true, "");
            }
            return new MutationResult(journal, focus.clearPendingAdvance(), false, true, "");
        }
        return new MutationResult(journal, focus, false, false, "");
    }

    private static FocusState reconcileExpiredFocus(JSONArray exercises, JSONObject timer, FocusState focus, long nowMs) {
        FocusState safe = focus != null ? focus : FocusState.empty();
        if (!safe.pendingAdvanceAfterRest) {
            return safe;
        }
        TimerInfo info = inspectTimer(timer, nowMs);
        if (info.state == TimerState.FINISHED || info.state == TimerState.NONE) {
            int[] nextPos = findNextPendingSet(exercises, safe.completedExerciseIndex, safe.completedSetIndex);
            if (nextPos != null) {
                return safe.withFocus(nextPos[0], nextPos[1]);
            }
            return safe.clearPendingAdvance();
        }
        return safe;
    }

    private static final class TimerInfo {
        final TimerState state;
        final int seconds;
        final long endsAtMs;
        final long remainingMs;

        TimerInfo(TimerState state, int seconds, long endsAtMs, long remainingMs) {
            this.state = state;
            this.seconds = seconds;
            this.endsAtMs = endsAtMs;
            this.remainingMs = remainingMs;
        }
    }

    private static TimerInfo inspectTimer(JSONObject timer, long nowMs) {
        if (timer == null) {
            return new TimerInfo(TimerState.NONE, 0, 0L, 0L);
        }
        int seconds = Math.max(0, timer.optInt("seconds", 0));
        if (timer.isNull("endsAt")) {
            if (seconds > 0) {
                return new TimerInfo(TimerState.PAUSED, seconds, 0L, seconds * 1000L);
            }
            return new TimerInfo(TimerState.FINISHED, 0, 0L, 0L);
        }
        long endsAt = timer.optLong("endsAt", 0L);
        if (endsAt <= 0L) {
            return seconds > 0
                    ? new TimerInfo(TimerState.PAUSED, seconds, 0L, seconds * 1000L)
                    : new TimerInfo(TimerState.FINISHED, 0, 0L, 0L);
        }
        long rawRemaining = endsAt - nowMs;
        if (rawRemaining <= 0L) {
            return new TimerInfo(TimerState.FINISHED, 0, endsAt, 0L);
        }
        long cappedRemaining = seconds > 0 ? Math.min(rawRemaining, seconds * 1000L) : rawRemaining;
        return new TimerInfo(TimerState.RUNNING, seconds, endsAt, cappedRemaining);
    }

    private static int countTotalSets(JSONArray exercises) {
        int total = 0;
        for (int i = 0; i < exercises.length(); i++) {
            JSONObject ex = exercises.optJSONObject(i);
            JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
            if (sets != null) total += sets.length();
        }
        return total;
    }

    private static int[] countWorkingSets(JSONArray exercises) {
        int completed = 0;
        int total = 0;
        for (int i = 0; i < exercises.length(); i++) {
            JSONObject ex = exercises.optJSONObject(i);
            JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
            if (sets == null) continue;
            for (int j = 0; j < sets.length(); j++) {
                JSONObject set = sets.optJSONObject(j);
                if (set == null || set.optBoolean("warmup", false)) continue;
                total++;
                if (set.optBoolean("completed", false)) completed++;
            }
        }
        return new int[] { completed, total };
    }

    private static boolean isValidPosition(JSONArray exercises, int exIdx, int setIdx) {
        if (exIdx < 0 || exIdx >= exercises.length()) return false;
        JSONObject ex = exercises.optJSONObject(exIdx);
        JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
        return sets != null && setIdx >= 0 && setIdx < sets.length() && sets.optJSONObject(setIdx) != null;
    }

    private static int[] resolvePosition(JSONArray exercises, int savedEx, int savedSet) {
        if (isValidPosition(exercises, savedEx, savedSet)) {
            return new int[] { savedEx, savedSet };
        }
        int[] firstPending = findFirstPendingSet(exercises);
        if (firstPending != null) return firstPending;
        return findLastSet(exercises);
    }

    private static int[] findFirstPendingSet(JSONArray exercises) {
        for (int i = 0; i < exercises.length(); i++) {
            JSONObject ex = exercises.optJSONObject(i);
            JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
            if (sets == null) continue;
            for (int j = 0; j < sets.length(); j++) {
                JSONObject set = sets.optJSONObject(j);
                if (set != null && !set.optBoolean("completed", false)) {
                    return new int[] { i, j };
                }
            }
        }
        return null;
    }

    private static int[] findNextPendingSet(JSONArray exercises, int fromEx, int fromSet) {
        boolean passedOrigin = fromEx < 0 || fromSet < 0;
        for (int i = 0; i < exercises.length(); i++) {
            JSONObject ex = exercises.optJSONObject(i);
            JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
            if (sets == null) continue;
            for (int j = 0; j < sets.length(); j++) {
                if (!passedOrigin) {
                    if (i == fromEx && j == fromSet) {
                        passedOrigin = true;
                    }
                    continue;
                }
                JSONObject set = sets.optJSONObject(j);
                if (set != null && !set.optBoolean("completed", false)) {
                    return new int[] { i, j };
                }
            }
        }
        int[] firstPending = findFirstPendingSet(exercises);
        if (firstPending != null && (firstPending[0] != fromEx || firstPending[1] != fromSet)) {
            return firstPending;
        }
        return findAdjacentSet(exercises, fromEx, fromSet, 1);
    }

    private static int[] findLastSet(JSONArray exercises) {
        for (int i = exercises.length() - 1; i >= 0; i--) {
            JSONObject ex = exercises.optJSONObject(i);
            JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
            if (sets != null && sets.length() > 0) {
                return new int[] { i, sets.length() - 1 };
            }
        }
        return new int[] { 0, 0 };
    }

    private static int[] findAdjacentSet(JSONArray exercises, int exIdx, int setIdx, int direction) {
        if (direction > 0) {
            for (int i = Math.max(0, exIdx); i < exercises.length(); i++) {
                JSONObject ex = exercises.optJSONObject(i);
                JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
                if (sets == null || sets.length() == 0) continue;
                int start = (i == exIdx) ? setIdx + 1 : 0;
                if (start < sets.length()) {
                    return new int[] { i, start };
                }
            }
            return null;
        }
        if (direction < 0) {
            for (int i = Math.min(exercises.length() - 1, exIdx); i >= 0; i--) {
                JSONObject ex = exercises.optJSONObject(i);
                JSONArray sets = ex != null ? ex.optJSONArray("sets") : null;
                if (sets == null || sets.length() == 0) continue;
                int start = (i == exIdx) ? setIdx - 1 : sets.length() - 1;
                if (start >= 0 && start < sets.length()) {
                    return new int[] { i, start };
                }
            }
        }
        return null;
    }

    private static int resolveMinimumReps(JSONObject set) {
        if (set == null || set.isNull("minimumReps")) return 0;
        int min = set.optInt("minimumReps", 0);
        return Math.min(0, min);
    }

    private static String readRawString(JSONObject obj, String key) {
        if (obj == null || obj.isNull(key)) return "";
        Object val = obj.opt(key);
        if (val == null || val == JSONObject.NULL) return "";
        return String.valueOf(val).trim();
    }

    private static int parseIntOrDefault(String raw, int fallback) {
        if (raw == null || raw.isEmpty()) return fallback;
        try {
            return (int) Math.round(Double.parseDouble(raw.replace(',', '.')));
        } catch (NumberFormatException ignored) {
            return fallback;
        }
    }

    private static Double parseDoubleOrNull(String raw) {
        if (raw == null || raw.isEmpty()) return null;
        try {
            double val = Double.parseDouble(raw.replace(',', '.'));
            return (Double.isNaN(val) || Double.isInfinite(val)) ? null : val;
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    private static double parseDoubleOrDefault(String raw, double fallback) {
        Double parsed = parseDoubleOrNull(raw);
        return parsed == null ? fallback : parsed;
    }
}
