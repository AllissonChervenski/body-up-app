package br.com.bodyup.diario;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.os.Build;

public final class RestTimerAlarmScheduler {
    private RestTimerAlarmScheduler() {}

    public static void sync(Context context, WorkoutDraftEngine.WidgetSnapshot snapshot) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        PendingIntent pendingIntent = WorkoutWidgetIntents.restAlarmBroadcast(context);
        if (snapshot == null
                || !snapshot.hasActiveDraft
                || snapshot.timerState != WorkoutDraftEngine.TimerState.RUNNING
                || snapshot.timerEndsAtMs <= System.currentTimeMillis()) {
            alarmManager.cancel(pendingIntent);
            return;
        }

        long triggerAtMillis = snapshot.timerEndsAtMs;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (alarmManager.canScheduleExactAlarms()) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                } else {
                    alarmManager.setWindow(AlarmManager.RTC_WAKEUP, triggerAtMillis, 2000L, pendingIntent);
                }
            } else {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            }
        } catch (SecurityException ignored) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
        }
    }

    public static boolean canScheduleExact(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return true;
        }
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return alarmManager != null && alarmManager.canScheduleExactAlarms();
    }
}
