package br.com.bodyup.diario;

import android.content.Context;

public final class WorkoutWidgetCoordinator {
    private WorkoutWidgetCoordinator() {}

    public static void syncAll(Context context) {
        WorkoutDraftEngine.WidgetSnapshot snapshot = WorkoutJournalStore.readSnapshot(
                context,
                System.currentTimeMillis(),
                "");
        syncAllWithSnapshot(context, snapshot);
    }

    public static void syncAllWithSnapshot(Context context, WorkoutDraftEngine.WidgetSnapshot snapshot) {
        ActiveWorkoutWidgetProvider.updateAll(context, snapshot);
        CompactWorkoutWidgetProvider.updateAll(context, snapshot);
        WorkoutLockScreenNotifier.syncActiveNotification(context, snapshot);
        RestTimerAlarmScheduler.sync(context, snapshot);
    }
}
