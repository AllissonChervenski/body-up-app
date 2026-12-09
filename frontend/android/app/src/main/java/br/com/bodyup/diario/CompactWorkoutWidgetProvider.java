package br.com.bodyup.diario;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

public class CompactWorkoutWidgetProvider extends AppWidgetProvider {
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
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, CompactWorkoutWidgetProvider.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews views = buildViews(context, snapshot);
        for (int id : ids) {
            manager.updateAppWidget(id, views);
        }
    }

    static RemoteViews buildViews(Context context, WorkoutDraftEngine.WidgetSnapshot s) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_compact_workout);

        if (s == null || !s.hasActiveDraft) {
            views.setViewVisibility(R.id.compact_idle_row, View.VISIBLE);
            views.setViewVisibility(R.id.compact_active_row, View.GONE);

            views.setOnClickPendingIntent(
                    R.id.compact_btn_new,
                    WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_NEW_WORKOUT, 202));
            if (s != null && s.hasLatestWorkout) {
                views.setViewVisibility(R.id.compact_btn_repeat, View.VISIBLE);
                views.setOnClickPendingIntent(
                        R.id.compact_btn_repeat,
                        WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_REPEAT_LATEST, 203));
            } else {
                views.setViewVisibility(R.id.compact_btn_repeat, View.GONE);
            }
            return views;
        }

        views.setViewVisibility(R.id.compact_idle_row, View.GONE);
        views.setViewVisibility(R.id.compact_active_row, View.VISIBLE);

        views.setTextViewText(R.id.compact_title, WorkoutLockScreenNotifier.formatExerciseHeader(s));
        String detail = (s.repRaw.isEmpty() ? "— reps" : s.repDisplay + " reps") + " × " + s.loadDisplay;
        if (s.completed) detail += " · ✓";
        views.setTextViewText(R.id.compact_detail, detail);

        views.setOnClickPendingIntent(
                R.id.compact_info_container,
                WorkoutWidgetIntents.openAppActivity(context, WorkoutWidgetIntents.APP_ACTION_OPEN_DRAFT, 201));

        WorkoutLockScreenNotifier.bindTimer(views, R.id.compact_chronometer, R.id.compact_timer_text, s, true);

        if (s.timerState == WorkoutDraftEngine.TimerState.RUNNING || s.timerState == WorkoutDraftEngine.TimerState.PAUSED) {
            views.setTextViewText(R.id.compact_action_btn, "+30s");
            views.setOnClickPendingIntent(
                    R.id.compact_action_btn,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_ADD_30, 109));
            views.setViewVisibility(R.id.compact_secondary_btn, View.VISIBLE);
            views.setTextViewText(R.id.compact_secondary_btn, "Pular");
            views.setOnClickPendingIntent(
                    R.id.compact_secondary_btn,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_SKIP, 111));
        } else {
            views.setTextViewText(R.id.compact_action_btn, "✓");
            views.setOnClickPendingIntent(
                    R.id.compact_action_btn,
                    WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_COMPLETE_SET, 106));
            if (s.timerState == WorkoutDraftEngine.TimerState.FINISHED) {
                views.setViewVisibility(R.id.compact_secondary_btn, View.VISIBLE);
                views.setTextViewText(R.id.compact_secondary_btn, "OK");
                views.setOnClickPendingIntent(
                        R.id.compact_secondary_btn,
                        WorkoutWidgetIntents.actionBroadcast(context, WorkoutWidgetIntents.ACTION_TIMER_SKIP, 111));
            } else {
                views.setViewVisibility(R.id.compact_secondary_btn, View.GONE);
            }
        }

        return views;
    }
}
