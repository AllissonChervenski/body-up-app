package br.com.bodyup.diario;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

public class ActiveWorkoutWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        WorkoutDraftEngine.WidgetSnapshot snapshot = WorkoutJournalStore.readSnapshot(
                context,
                System.currentTimeMillis(),
                "");
        for (int appWidgetId : appWidgetIds) {
            appWidgetManager.updateAppWidget(appWidgetId, buildViews(context, snapshot));
        }
    }

    public static void updateAll(Context context, WorkoutDraftEngine.WidgetSnapshot snapshot) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ActiveWorkoutWidgetProvider.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews views = buildViews(context, snapshot);
        for (int id : ids) {
            manager.updateAppWidget(id, views);
        }
    }

    static RemoteViews buildViews(Context context, WorkoutDraftEngine.WidgetSnapshot s) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_active_workout);

        if (s == null || !s.hasActiveDraft) {
            views.setViewVisibility(R.id.widget_idle_container, View.VISIBLE);
            views.setViewVisibility(R.id.widget_active_container, View.GONE);

            if (s != null && s.hasLatestWorkout) {
                String summary = s.latestWorkoutName;
                if (!s.latestWorkoutDate.isEmpty()) {
                    summary += " · " + s.latestWorkoutDate;
                }
                if (s.latestTotalSets > 0) {
                    summary += " · " + s.latestTotalSets + (s.latestTotalSets == 1 ? " série" : " séries");
                }
                views.setTextViewText(R.id.widget_idle_subtitle, "Último: " + summary);
                views.setViewVisibility(R.id.widget_btn_repeat_latest, View.VISIBLE);
                views.setOnClickPendingIntent(
                        R.id.widget_btn_repeat_latest,
                        WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_REPEAT_LATEST, 203));
            } else {
                views.setTextViewText(R.id.widget_idle_subtitle, "Nenhum treino em andamento.");
                views.setViewVisibility(R.id.widget_btn_repeat_latest, View.GONE);
            }

            views.setOnClickPendingIntent(
                    R.id.widget_btn_new_workout,
                    WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_NEW_WORKOUT, 202));
            views.setOnClickPendingIntent(
                    R.id.widget_btn_open_library,
                    WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_OPEN_LIBRARY, 204));
            return views;
        }

        views.setViewVisibility(R.id.widget_idle_container, View.GONE);
        views.setViewVisibility(R.id.widget_active_container, View.VISIBLE);

        views.setTextViewText(R.id.widget_workout_title, s.workoutName);
        views.setTextViewText(R.id.widget_exercise_name, s.exerciseName);
        views.setTextViewText(R.id.widget_set_meta, WorkoutLockScreenNotifier.buildSetMeta(s));

        views.setTextViewText(R.id.widget_rep_value, s.repDisplay);
        views.setTextViewText(R.id.widget_load_value, s.loadDisplay);
        views.setTextViewText(R.id.widget_load_step, "±" + s.loadStepDisplay);

        views.setOnClickPendingIntent(
                R.id.widget_header_open,
                WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_OPEN_DRAFT, 201));
        views.setOnClickPendingIntent(
                R.id.widget_btn_prev,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_PREV_SET, 107));
        views.setOnClickPendingIntent(
                R.id.widget_btn_next,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_NEXT_SET, 108));
        views.setOnClickPendingIntent(
                R.id.widget_rep_dec,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_REP_DEC, 102));
        views.setOnClickPendingIntent(
                R.id.widget_rep_inc,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_REP_INC, 101));
        views.setOnClickPendingIntent(
                R.id.widget_load_dec,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_LOAD_DEC, 104));
        views.setOnClickPendingIntent(
                R.id.widget_load_inc,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_LOAD_INC, 103));
        views.setOnClickPendingIntent(
                R.id.widget_load_step,
                WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_LOAD_STEP_CYCLE, 105));

        if (!s.statusMessage.isEmpty()) {
            views.setViewVisibility(R.id.widget_status_msg, View.VISIBLE);
            views.setTextViewText(R.id.widget_status_msg, s.statusMessage);
        } else {
            views.setViewVisibility(R.id.widget_status_msg, View.GONE);
        }

        if (s.timerState == WorkoutDraftEngine.TimerState.NONE) {
            views.setViewVisibility(R.id.widget_timer_row, View.GONE);
            views.setViewVisibility(R.id.widget_complete_btn, View.VISIBLE);
            views.setTextViewText(
                    R.id.widget_complete_btn,
                    s.completed ? "✓ Concluída · Iniciar descanso" : "✓ Concluir série");
            views.setOnClickPendingIntent(
                    R.id.widget_complete_btn,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_COMPLETE_SET, 106));
        } else {
            views.setViewVisibility(R.id.widget_timer_row, View.VISIBLE);
            views.setViewVisibility(R.id.widget_complete_btn, View.GONE);
            WorkoutLockScreenNotifier.bindTimer(views, R.id.widget_timer_chronometer, R.id.widget_timer_text, s, false);

            views.setOnClickPendingIntent(
                    R.id.widget_timer_add30,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_ADD_30, 109));
            views.setOnClickPendingIntent(
                    R.id.widget_timer_skip,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_SKIP, 111));

            if (s.timerState == WorkoutDraftEngine.TimerState.FINISHED) {
                views.setViewVisibility(R.id.widget_timer_pause, View.GONE);
                views.setTextViewText(R.id.widget_timer_skip, "Fechar");
                views.setViewVisibility(R.id.widget_timer_complete_next, View.VISIBLE);
                views.setOnClickPendingIntent(
                        R.id.widget_timer_complete_next,
                        WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_COMPLETE_SET, 106));
            } else {
                views.setViewVisibility(R.id.widget_timer_pause, View.VISIBLE);
                views.setViewVisibility(R.id.widget_timer_complete_next, View.GONE);
                views.setTextViewText(
                        R.id.widget_timer_pause,
                        s.timerState == WorkoutDraftEngine.TimerState.PAUSED ? "Retomar" : "Pausar");
                views.setTextViewText(R.id.widget_timer_skip, "Pular");
                views.setOnClickPendingIntent(
                        R.id.widget_timer_pause,
                        WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_TOGGLE_PAUSE, 110));
            }
        }

        return views;
    }
}
