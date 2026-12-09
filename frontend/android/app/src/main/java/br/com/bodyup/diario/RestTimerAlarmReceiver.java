package br.com.bodyup.diario;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class RestTimerAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !WorkoutWidgetIntents.ACTION_REST_ALARM_FIRED.equals(intent.getAction())) {
            return;
        }
        long nowMs = System.currentTimeMillis();
        WorkoutJournalStore.MutationOutcome outcome = WorkoutJournalStore.mutate(
                context,
                nowMs,
                WorkoutDraftEngine::onRestTimerFinished);

        WorkoutWidgetCoordinator.syncAllWithSnapshot(context, outcome.snapshot);

        if (outcome.snapshot.hasActiveDraft
                && outcome.snapshot.timerState == WorkoutDraftEngine.TimerState.FINISHED
                && WorkoutJournalStore.markRestAlertSentIfNeeded(context, outcome.snapshot.timerEndsAtMs)) {
            WorkoutLockScreenNotifier.showRestCompletedAlert(context, outcome.snapshot);
        }
    }
}
