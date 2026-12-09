package br.com.bodyup.diario;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

public final class WorkoutWidgetIntents {
    public static final String EXTRA_WIDGET_ACTION = "bodyup_widget_action";

    public static final String APP_ACTION_OPEN_DRAFT = "open_draft";
    public static final String APP_ACTION_NEW_WORKOUT = "new_workout";
    public static final String APP_ACTION_REPEAT_LATEST = "repeat_latest";
    public static final String APP_ACTION_OPEN_LIBRARY = "open_library";

    public static final String ACTION_REP_INC = "br.com.bodyup.diario.action.REP_INC";
    public static final String ACTION_REP_DEC = "br.com.bodyup.diario.action.REP_DEC";
    public static final String ACTION_LOAD_INC = "br.com.bodyup.diario.action.LOAD_INC";
    public static final String ACTION_LOAD_DEC = "br.com.bodyup.diario.action.LOAD_DEC";
    public static final String ACTION_LOAD_STEP_CYCLE = "br.com.bodyup.diario.action.LOAD_STEP_CYCLE";
    public static final String ACTION_COMPLETE_SET = "br.com.bodyup.diario.action.COMPLETE_SET";
    public static final String ACTION_PREV_SET = "br.com.bodyup.diario.action.PREV_SET";
    public static final String ACTION_NEXT_SET = "br.com.bodyup.diario.action.NEXT_SET";
    public static final String ACTION_TIMER_ADD_30 = "br.com.bodyup.diario.action.TIMER_ADD_30";
    public static final String ACTION_TIMER_TOGGLE_PAUSE = "br.com.bodyup.diario.action.TIMER_TOGGLE_PAUSE";
    public static final String ACTION_TIMER_SKIP = "br.com.bodyup.diario.action.TIMER_SKIP";
    public static final String ACTION_DISMISS_ALERT = "br.com.bodyup.diario.action.DISMISS_ALERT";
    public static final String ACTION_REST_ALARM_FIRED = "br.com.bodyup.diario.action.REST_ALARM_FIRED";

    private WorkoutWidgetIntents() {}

    public static PendingIntent actionBroadcast(Context context, String action, int requestCode) {
        Intent intent = new Intent(context, WorkoutWidgetActionReceiver.class);
        intent.setAction(action);
        return PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static PendingIntent restAlarmBroadcast(Context context) {
        Intent intent = new Intent(context, RestTimerAlarmReceiver.class);
        intent.setAction(ACTION_REST_ALARM_FIRED);
        return PendingIntent.getBroadcast(
                context,
                120,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static PendingIntent openAppActivity(Context context, String appAction, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction("br.com.bodyup.diario.open." + appAction);
        intent.putExtra(EXTRA_WIDGET_ACTION, appAction);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
