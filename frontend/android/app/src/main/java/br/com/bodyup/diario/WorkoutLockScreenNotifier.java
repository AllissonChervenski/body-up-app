package br.com.bodyup.diario;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

public final class WorkoutLockScreenNotifier {
    public static final String CHANNEL_ACTIVE_WORKOUT = "body_up_active_workout";
    public static final String CHANNEL_REST_DONE = "body_up_rest_done";
    public static final int NOTIFICATION_ID_ACTIVE = 4101;
    public static final int NOTIFICATION_ID_REST_DONE = 4102;

    private WorkoutLockScreenNotifier() {}

    public static void ensureChannels(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        NotificationChannel activeChannel = new NotificationChannel(
                CHANNEL_ACTIVE_WORKOUT,
                "Treino ativo na tela de bloqueio",
                NotificationManager.IMPORTANCE_LOW);
        activeChannel.setDescription("Controles rápidos de repetições, carga e descanso na tela de bloqueio.");
        activeChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        activeChannel.setShowBadge(false);
        manager.createNotificationChannel(activeChannel);

        NotificationChannel restDoneChannel = new NotificationChannel(
                CHANNEL_REST_DONE,
                "Descanso concluído",
                NotificationManager.IMPORTANCE_HIGH);
        restDoneChannel.setDescription("Aviso sonoro e vibração quando o tempo de descanso chega a zero.");
        restDoneChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        restDoneChannel.enableVibration(true);
        manager.createNotificationChannel(restDoneChannel);
    }

    public static boolean canPostNotifications(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                return false;
            }
        }
        return NotificationManagerCompat.from(context).areNotificationsEnabled();
    }

    public static void syncActiveNotification(Context context, WorkoutDraftEngine.WidgetSnapshot snapshot) {
        ensureChannels(context);
        NotificationManagerCompat manager = NotificationManagerCompat.from(context);

        if (snapshot == null || !snapshot.hasActiveDraft || !WorkoutJournalStore.isLockScreenEnabled(context)) {
            manager.cancel(NOTIFICATION_ID_ACTIVE);
            manager.cancel(NOTIFICATION_ID_REST_DONE);
            return;
        }
        if (!canPostNotifications(context)) {
            return;
        }

        if (snapshot.timerState != WorkoutDraftEngine.TimerState.FINISHED) {
            manager.cancel(NOTIFICATION_ID_REST_DONE);
        }

        RemoteViews collapsed = buildCollapsedView(context, snapshot);
        RemoteViews expanded = buildExpandedView(context, snapshot);

        Notification notification = new NotificationCompat.Builder(context, CHANNEL_ACTIVE_WORKOUT)
                .setSmallIcon(R.drawable.ic_notification_bodyup)
                .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
                .setCustomContentView(collapsed)
                .setCustomBigContentView(expanded)
                .setContentIntent(WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_OPEN_DRAFT, 201))
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setCategory(NotificationCompat.CATEGORY_WORKOUT)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();

        try {
            manager.notify(NOTIFICATION_ID_ACTIVE, notification);
        } catch (SecurityException ignored) {
        }
    }

    public static void showRestCompletedAlert(Context context, WorkoutDraftEngine.WidgetSnapshot snapshot) {
        ensureChannels(context);
        if (!canPostNotifications(context) || !WorkoutJournalStore.isLockScreenEnabled(context)) {
            return;
        }

        String subtitle = snapshot != null && snapshot.hasActiveDraft
                ? "Próxima: " + snapshot.exerciseName + " · Série " + snapshot.setLabel
                : "Hora da próxima série!";

        Notification notification = new NotificationCompat.Builder(context, CHANNEL_REST_DONE)
                .setSmallIcon(R.drawable.ic_notification_bodyup)
                .setContentTitle("Descanso concluído!")
                .setContentText(subtitle)
                .setContentIntent(WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_OPEN_DRAFT, 201))
                .setAutoCancel(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_SOUND | NotificationCompat.DEFAULT_VIBRATE)
                .addAction(
                        0,
                        "+30 s",
                        WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_ADD_30, 109))
                .addAction(
                        0,
                        "OK",
                        WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_DISMISS_ALERT, 112))
                .build();

        try {
            NotificationManagerCompat.from(context).notify(NOTIFICATION_ID_REST_DONE, notification);
        } catch (SecurityException ignored) {
        }
    }

    public static void cancelRestCompletedAlert(Context context) {
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID_REST_DONE);
    }

    private static RemoteViews buildCollapsedView(Context context, WorkoutDraftEngine.WidgetSnapshot s) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.notification_workout_collapsed);
        views.setTextViewText(R.id.notif_collapsed_title, formatExerciseHeader(s));

        String metrics = (s.repRaw.isEmpty() ? "— reps" : s.repDisplay + " reps") + " × " + s.loadDisplay;
        if (s.completed) {
            metrics += " · ✓";
        }
        views.setTextViewText(R.id.notif_collapsed_metrics, metrics);

        bindTimer(views, R.id.notif_collapsed_chronometer, R.id.notif_collapsed_timer_text, s, true);

        if (s.timerState == WorkoutDraftEngine.TimerState.RUNNING || s.timerState == WorkoutDraftEngine.TimerState.PAUSED) {
            views.setTextViewText(R.id.notif_collapsed_action, "+30s");
            views.setOnClickPendingIntent(
                    R.id.notif_collapsed_action,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_ADD_30, 109));
        } else {
            views.setTextViewText(R.id.notif_collapsed_action, "✓");
            views.setOnClickPendingIntent(
                    R.id.notif_collapsed_action,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_COMPLETE_SET, 106));
        }
        return views;
    }

    private static RemoteViews buildExpandedView(Context context, WorkoutDraftEngine.WidgetSnapshot s) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.notification_workout_expanded);
        views.setTextViewText(R.id.notif_exercise_name, s.exerciseName);
        views.setTextViewText(R.id.notif_set_meta, buildSetMeta(s));

        views.setTextViewText(R.id.notif_rep_value, s.repDisplay);
        views.setTextViewText(R.id.notif_load_value, s.loadDisplay);
        views.setTextViewText(R.id.notif_load_step, "±" + s.loadStepDisplay);

        views.setOnClickPendingIntent(
                R.id.notif_btn_prev,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_PREV_SET, 107));
        views.setOnClickPendingIntent(
                R.id.notif_btn_next,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_NEXT_SET, 108));
        views.setOnClickPendingIntent(
                R.id.notif_rep_dec,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_REP_DEC, 102));
        views.setOnClickPendingIntent(
                R.id.notif_rep_inc,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_REP_INC, 101));
        views.setOnClickPendingIntent(
                R.id.notif_load_dec,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_LOAD_DEC, 104));
        views.setOnClickPendingIntent(
                R.id.notif_load_inc,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_LOAD_INC, 103));
        views.setOnClickPendingIntent(
                R.id.notif_load_step,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_LOAD_STEP_CYCLE, 105));

        if (!s.statusMessage.isEmpty()) {
            views.setViewVisibility(R.id.notif_status_msg, View.VISIBLE);
            views.setTextViewText(R.id.notif_status_msg, s.statusMessage);
        } else {
            views.setViewVisibility(R.id.notif_status_msg, View.GONE);
        }

        if (s.timerState == WorkoutDraftEngine.TimerState.NONE) {
            views.setViewVisibility(R.id.notif_timer_row, View.GONE);
            views.setViewVisibility(R.id.notif_complete_btn, View.VISIBLE);
            views.setTextViewText(R.id.notif_complete_btn, s.completed ? "✓ Concluída · Repetir descanso" : "✓ Concluir série");
            views.setOnClickPendingIntent(
                    R.id.notif_complete_btn,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_COMPLETE_SET, 106));
        } else {
            views.setViewVisibility(R.id.notif_timer_row, View.VISIBLE);
            views.setViewVisibility(R.id.notif_complete_btn, View.GONE);
            bindTimer(views, R.id.notif_timer_chronometer, R.id.notif_timer_text, s, false);

            views.setOnClickPendingIntent(
                    R.id.notif_timer_add30,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_ADD_30, 109));
            views.setOnClickPendingIntent(
                    R.id.notif_timer_skip,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_SKIP, 111));

            if (s.timerState == WorkoutDraftEngine.TimerState.FINISHED) {
                views.setViewVisibility(R.id.notif_timer_pause, View.GONE);
                views.setViewVisibility(R.id.notif_timer_complete_next, View.VISIBLE);
                views.setOnClickPendingIntent(
                        R.id.notif_timer_complete_next,
                        WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_COMPLETE_SET, 106));
                views.setTextViewText(R.id.notif_timer_skip, "Fechar");
            } else {
                views.setViewVisibility(R.id.notif_timer_pause, View.VISIBLE);
                views.setViewVisibility(R.id.notif_timer_complete_next, View.GONE);
                views.setTextViewText(
                        R.id.notif_timer_pause,
                        s.timerState == WorkoutDraftEngine.TimerState.PAUSED ? "Retomar" : "Pausar");
                views.setTextViewText(R.id.notif_timer_skip, "Pular");
                views.setOnClickPendingIntent(
                        R.id.notif_timer_pause,
                        WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_TOGGLE_PAUSE, 110));
            }
        }

        return views;
    }

    static void bindTimer(
            RemoteViews views,
            int chronometerId,
            int fallbackTextId,
            WorkoutDraftEngine.WidgetSnapshot s,
            boolean compact) {
        if (s.timerState == WorkoutDraftEngine.TimerState.RUNNING) {
            long base = SystemClock.elapsedRealtime() + Math.max(0L, s.timerRemainingMs);
            views.setViewVisibility(chronometerId, View.VISIBLE);
            views.setViewVisibility(fallbackTextId, View.GONE);
            views.setChronometerCountDown(chronometerId, true);
            views.setChronometer(chronometerId, base, compact ? "%s" : "Descanso %s", true);
        } else if (s.timerState == WorkoutDraftEngine.TimerState.PAUSED) {
            views.setChronometer(chronometerId, SystemClock.elapsedRealtime(), null, false);
            views.setViewVisibility(chronometerId, View.GONE);
            views.setViewVisibility(fallbackTextId, View.VISIBLE);
            views.setTextViewText(
                    fallbackTextId,
                    (compact ? "⏸ " : "Pausado ") + WorkoutDraftEngine.formatTime(s.timerSeconds));
        } else if (s.timerState == WorkoutDraftEngine.TimerState.FINISHED) {
            views.setChronometer(chronometerId, SystemClock.elapsedRealtime(), null, false);
            views.setViewVisibility(chronometerId, View.GONE);
            views.setViewVisibility(fallbackTextId, View.VISIBLE);
            views.setTextViewText(fallbackTextId, compact ? "Descanso ✓" : "Descanso concluído!");
        } else {
            views.setChronometer(chronometerId, SystemClock.elapsedRealtime(), null, false);
            views.setViewVisibility(chronometerId, View.GONE);
            views.setViewVisibility(fallbackTextId, View.GONE);
        }
    }

    static String formatExerciseHeader(WorkoutDraftEngine.WidgetSnapshot s) {
        return s.exerciseName + " · S" + s.setLabel + "/" + s.setCount;
    }

    static String buildSetMeta(WorkoutDraftEngine.WidgetSnapshot s) {
        StringBuilder sb = new StringBuilder();
        sb.append("Série ").append(s.setLabel).append("/").append(s.setCount);
        if (s.warmup) sb.append(" · Aquec.");
        if (s.hasDrops) sb.append(" · Drop");
        if (s.completed) sb.append(" · Concluída");
        return sb.toString();
    }
}
