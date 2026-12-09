package br.com.bodyup.diario;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

public class WorkoutDraftEngineTest {
    private static JSONObject sampleJournal() throws Exception {
        JSONObject journal = new JSONObject();

        JSONObject latestWorkout = new JSONObject();
        latestWorkout.put("workoutName", "Push A");
        latestWorkout.put("date", "08/12/2026");
        latestWorkout.put("totalSets", 12);
        journal.put("workouts", new JSONArray().put(latestWorkout));

        JSONObject goals = new JSONObject();
        JSONObject supinoGoal = new JSONObject();
        supinoGoal.put("increment", 5.0);
        goals.put(WorkoutDraftEngine.goalKey("Ana", "Supino reto"), supinoGoal);
        journal.put("goals", goals);

        JSONObject set1 = new JSONObject();
        set1.put("key", "set-0");
        set1.put("label", "1");
        set1.put("rep", "10");
        set1.put("load", "60");
        set1.put("warmup", false);
        set1.put("completed", false);
        set1.put("drops", new JSONArray().put(new JSONObject().put("rep", "6").put("load", "40")));

        JSONObject set2 = new JSONObject();
        set2.put("key", "set-1");
        set2.put("label", "2");
        set2.put("rep", "8");
        set2.put("load", "60");
        set2.put("warmup", false);
        set2.put("completed", false);

        JSONObject ex1 = new JSONObject();
        ex1.put("key", "exercise-0");
        ex1.put("name", "Supino reto");
        ex1.put("sets", new JSONArray().put(set1).put(set2));

        JSONObject ex2Set1 = new JSONObject();
        ex2Set1.put("key", "set-0");
        ex2Set1.put("label", "1");
        ex2Set1.put("rep", "");
        ex2Set1.put("load", "");
        ex2Set1.put("warmup", true);
        ex2Set1.put("completed", false);

        JSONObject ex2 = new JSONObject();
        ex2.put("key", "exercise-1");
        ex2.put("name", "Tríceps corda");
        ex2.put("sets", new JSONArray().put(ex2Set1));

        JSONObject draft = new JSONObject();
        draft.put("workoutName", "Peito e Tríceps");
        draft.put("athlete", "Ana");
        draft.put("timer", JSONObject.NULL);
        draft.put("exercises", new JSONArray().put(ex1).put(ex2));
        journal.put("draft", draft);
        return journal;
    }

    @Test
    public void stepsRepsLoadAndCyclesLoadIncrementsCorrectly() throws Exception {
        JSONObject journal = sampleJournal();
        WorkoutDraftEngine.FocusState focus = WorkoutDraftEngine.FocusState.empty();
        long now = 1_000_000L;

        // Usa incremento cadastrado na meta do exercício (5 kg)
        WorkoutDraftEngine.WidgetSnapshot initial = WorkoutDraftEngine.buildSnapshot(journal, focus, now, "");
        assertEquals(5.0, initial.effectiveLoadStep, 0.0001);
        assertEquals("5", initial.loadStepDisplay);
        assertEquals("60 kg", initial.loadDisplay);
        assertTrue(initial.hasDrops);

        // Aumenta carga em +5 kg -> 65 kg
        WorkoutDraftEngine.MutationResult loadUp = WorkoutDraftEngine.stepLoad(journal, focus, 1, now);
        assertTrue(loadUp.journalChanged);
        assertEquals("65", loadUp.journal.getJSONObject("draft").getJSONArray("exercises")
                .getJSONObject(0).getJSONArray("sets").getJSONObject(0).getString("load"));

        // Alterna incremento com botão rápido: 5 -> 0.5 -> 1 -> 2.5 -> 5
        WorkoutDraftEngine.MutationResult c1 = WorkoutDraftEngine.cycleLoadStep(loadUp.journal, loadUp.focusState, now);
        assertEquals(0.5, c1.focusState.loadStepOverride, 0.0001);
        WorkoutDraftEngine.MutationResult c2 = WorkoutDraftEngine.cycleLoadStep(c1.journal, c1.focusState, now);
        assertEquals(1.0, c2.focusState.loadStepOverride, 0.0001);
        WorkoutDraftEngine.MutationResult c3 = WorkoutDraftEngine.cycleLoadStep(c2.journal, c2.focusState, now);
        assertEquals(2.5, c3.focusState.loadStepOverride, 0.0001);

        // Diminui carga com passo 2.5 -> 62.5 kg
        WorkoutDraftEngine.MutationResult loadDown = WorkoutDraftEngine.stepLoad(c3.journal, c3.focusState, -1, now);
        assertEquals("62.5", loadDown.journal.getJSONObject("draft").getJSONArray("exercises")
                .getJSONObject(0).getJSONArray("sets").getJSONObject(0).getString("load"));
        assertEquals("62,5 kg", WorkoutDraftEngine.buildSnapshot(loadDown.journal, loadDown.focusState, now, "").loadDisplay);

        // Ajusta repetições (+1 e -1) e preserva drops
        WorkoutDraftEngine.MutationResult repUp = WorkoutDraftEngine.stepReps(loadDown.journal, loadDown.focusState, 1, now);
        assertEquals("11", repUp.journal.getJSONObject("draft").getJSONArray("exercises")
                .getJSONObject(0).getJSONArray("sets").getJSONObject(0).getString("rep"));
        assertEquals(1, repUp.journal.getJSONObject("draft").getJSONArray("exercises")
                .getJSONObject(0).getJSONArray("sets").getJSONObject(0).getJSONArray("drops").length());
    }

    @Test
    public void staysOnCompletedSetDuringRestAndAdvancesOnlyWhenRestEnds() throws Exception {
        JSONObject journal = sampleJournal();
        WorkoutDraftEngine.FocusState focus = WorkoutDraftEngine.FocusState.empty();
        long t0 = 1_000_000L;

        // Conclui série 1 (trabalho, sem nota de esforço -> 120s de descanso)
        WorkoutDraftEngine.MutationResult completed = WorkoutDraftEngine.completeFocusedSet(journal, focus, t0);
        assertTrue(completed.journalChanged);
        assertEquals(0, completed.focusState.exerciseIndex);
        assertEquals(0, completed.focusState.setIndex);
        assertTrue(completed.focusState.pendingAdvanceAfterRest);

        // Durante o descanso (t0 + 30s), permanece na série 1 recém-concluída
        WorkoutDraftEngine.WidgetSnapshot midRest = WorkoutDraftEngine.buildSnapshot(
                completed.journal, completed.focusState, t0 + 30_000L, "");
        assertEquals(0, midRest.exerciseIndex);
        assertEquals(0, midRest.setIndex);
        assertTrue(midRest.completed);
        assertEquals(WorkoutDraftEngine.TimerState.RUNNING, midRest.timerState);
        assertEquals(90_000L, midRest.timerRemainingMs);

        // Ao terminar o descanso (t0 + 120s), avança automaticamente para a série 2
        WorkoutDraftEngine.MutationResult finished = WorkoutDraftEngine.onRestTimerFinished(
                completed.journal, completed.focusState, t0 + 120_000L);
        assertTrue(finished.focusChanged);
        assertEquals(0, finished.focusState.exerciseIndex);
        assertEquals(1, finished.focusState.setIndex);
        assertFalse(finished.focusState.pendingAdvanceAfterRest);

        WorkoutDraftEngine.WidgetSnapshot afterRest = WorkoutDraftEngine.buildSnapshot(
                finished.journal, finished.focusState, t0 + 120_000L, "");
        assertEquals("2", afterRest.setLabel);
        assertEquals(WorkoutDraftEngine.TimerState.FINISHED, afterRest.timerState);
    }

    @Test
    public void skippingRestAdvancesToNextPendingSetAndRespectsManualNavigation() throws Exception {
        JSONObject journal = sampleJournal();
        long t0 = 1_000_000L;

        WorkoutDraftEngine.MutationResult completed = WorkoutDraftEngine.completeFocusedSet(
                journal, WorkoutDraftEngine.FocusState.empty(), t0);

        // Pular descanso avança imediatamente para a série 2
        WorkoutDraftEngine.MutationResult skipped = WorkoutDraftEngine.skipOrCloseRest(
                completed.journal, completed.focusState, t0 + 10_000L);
        assertTrue(skipped.journalChanged);
        assertEquals(0, skipped.focusState.exerciseIndex);
        assertEquals(1, skipped.focusState.setIndex);
        assertFalse(skipped.focusState.pendingAdvanceAfterRest);

        // Série 2 tem 8 reps vs 10 reps da série 1 à mesma carga (60kg) => queda de 20% => descanso de 180s
        WorkoutDraftEngine.MutationResult completedSet2 = WorkoutDraftEngine.completeFocusedSet(
                skipped.journal, skipped.focusState, t0 + 20_000L);
        assertEquals(180, completedSet2.journal.getJSONObject("draft").getJSONObject("timer").getInt("seconds"));

        // Pausar, +30s e retomar
        WorkoutDraftEngine.MutationResult paused = WorkoutDraftEngine.togglePauseRest(
                completedSet2.journal, completedSet2.focusState, t0 + 30_000L);
        WorkoutDraftEngine.WidgetSnapshot pausedSnap = WorkoutDraftEngine.buildSnapshot(
                paused.journal, paused.focusState, t0 + 30_000L, "");
        assertEquals(WorkoutDraftEngine.TimerState.PAUSED, pausedSnap.timerState);
        assertEquals(170, pausedSnap.timerSeconds);

        WorkoutDraftEngine.MutationResult plus30 = WorkoutDraftEngine.addRestSeconds(
                paused.journal, paused.focusState, 30, t0 + 30_000L);
        assertEquals(200, plus30.journal.getJSONObject("draft").getJSONObject("timer").getInt("seconds"));

        // Se o usuário navegar manualmente durante o descanso, cancela o auto-avanço pendente
        WorkoutDraftEngine.MutationResult manualNav = WorkoutDraftEngine.navigateSet(
                plus30.journal, plus30.focusState, -1, t0 + 35_000L);
        assertEquals(0, manualNav.focusState.exerciseIndex);
        assertEquals(0, manualNav.focusState.setIndex);
        assertFalse(manualNav.focusState.pendingAdvanceAfterRest);
    }

    @Test
    public void blocksCompletionWithoutRepsAndSuggests30sForWarmup() throws Exception {
        JSONObject journal = sampleJournal();
        long t0 = 5_000_000L;

        // Navega até exercício 2, série 1 (aquecimento com rep vazio)
        WorkoutDraftEngine.FocusState warmupFocus = new WorkoutDraftEngine.FocusState(1, 0, 0.0, false, -1, -1);
        WorkoutDraftEngine.MutationResult blocked = WorkoutDraftEngine.completeFocusedSet(journal, warmupFocus, t0);
        assertFalse(blocked.journalChanged);
        assertEquals("Defina as reps", blocked.statusMessage);

        // Incrementa reps ("" -> "1") e conclui -> aquecimento sugere 30s
        WorkoutDraftEngine.MutationResult rep1 = WorkoutDraftEngine.stepReps(journal, warmupFocus, 1, t0);
        WorkoutDraftEngine.MutationResult doneWarmup = WorkoutDraftEngine.completeFocusedSet(rep1.journal, rep1.focusState, t0);
        assertTrue(doneWarmup.journalChanged);
        assertEquals(30, doneWarmup.journal.getJSONObject("draft").getJSONObject("timer").getInt("seconds"));
    }

    @Test
    public void buildsIdleSnapshotWithLatestWorkoutSummaryWhenDraftIsNull() throws Exception {
        JSONObject journal = sampleJournal();
        journal.put("draft", JSONObject.NULL);

        WorkoutDraftEngine.WidgetSnapshot idle = WorkoutDraftEngine.buildSnapshot(
                journal, WorkoutDraftEngine.FocusState.empty(), 1_000L, "");
        assertFalse(idle.hasActiveDraft);
        assertTrue(idle.hasLatestWorkout);
        assertEquals("Push A", idle.latestWorkoutName);
        assertEquals("08/12/2026", idle.latestWorkoutDate);
        assertEquals(12, idle.latestTotalSets);
    }
}
