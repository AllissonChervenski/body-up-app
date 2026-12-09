package br.com.bodyup.diario;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class WorkoutWidgetActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        long nowMs = System.currentTimeMillis();

        if (WorkoutWidgetIntents.ACTION_DISMISS_ALERT.equals(action)) {
            WorkoutLockScreenNotifier.cancelRestCompletedAlert(context);
            WorkoutJournalStore.MutationOutcome outcome = WorkoutJournalStore.mutate(
                    context, nowMs, WorkoutDraftEngine::skipOrCloseRest);
            WorkoutWidgetCoordinator.syncAllWithSnapshot(context, outcome.snapshot);
            if (outcome.journalChanged) {
                WorkoutStoragePlugin.notifyNativeJournalChanged(outcome.revision);
            }
            return;
        }

        WorkoutJournalStore.DraftMutation mutation = resolveMutation(action);
        if (mutation == null) return;

        WorkoutJournalStore.MutationOutcome outcome = WorkoutJournalStore.mutate(context, nowMs, mutation);
        WorkoutWidgetCoordinator.syncAllWithSnapshot(context, outcome.snapshot);
        if (outcome.journalChanged) {
            WorkoutStoragePlugin.notifyNativeJournalChanged(outcome.revision);
        }
    }

    private WorkoutJournalStore.DraftMutation resolveMutation(String action) {
        switch (action) {
            case WorkoutWidgetIntents.ACTION_REP_INC:
                return (journal, focus, now) -> WorkoutDraftEngine.stepReps(journal, focus, 1, now);
            case WorkoutWidgetIntents.ACTION_REP_DEC:
                return (journal, focus, now) -> WorkoutDraftEngine.stepReps(journal, focus, -1, now);
            case WorkoutWidgetIntents.ACTION_LOAD_INC:
                return (journal, focus, now) -> WorkoutDraftEngine.stepLoad(journal, focus, 1, now);
            case WorkoutWidgetIntents.ACTION_LOAD_DEC:
                return (journal, focus, now) -> WorkoutDraftEngine.stepLoad(journal, focus, -1, now);
            case WorkoutWidgetIntents.ACTION_LOAD_STEP_CYCLE:
                return WorkoutDraftEngine::cycleLoadStep;
            case WorkoutWidgetIntents.ACTION_COMPLETE_SET:
                return WorkoutDraftEngine::completeFocusedSet;
            case WorkoutWidgetIntents.ACTION_PREV_SET:
                return (journal, focus, now) -> WorkoutDraftEngine.navigateSet(journal, focus, -1, now);
            case WorkoutWidgetIntents.ACTION_NEXT_SET:
                return (journal, focus, now) -> WorkoutDraftEngine.navigateSet(journal, focus, 1, now);
            case WorkoutWidgetIntents.ACTION_TIMER_ADD_30:
                return (journal, focus, now) -> WorkoutDraftEngine.addRestSeconds(journal, focus, 30, now);
            case WorkoutWidgetIntents.ACTION_TIMER_TOGGLE_PAUSE:
                return WorkoutDraftEngine::togglePauseRest;
            case WorkoutWidgetIntents.ACTION_TIMER_SKIP:
                return WorkoutDraftEngine::skipOrCloseRest;
            default:
                return null;
        }
    }
}
