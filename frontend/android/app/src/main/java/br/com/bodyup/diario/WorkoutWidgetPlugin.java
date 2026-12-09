package br.com.bodyup.diario;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.lang.ref.WeakReference;

@CapacitorPlugin(
        name = "WorkoutWidget",
        permissions = {
                @Permission(
                        alias = "notifications",
                        strings = { Manifest.permission.POST_NOTIFICATIONS })
        })
public class WorkoutWidgetPlugin extends Plugin {
    private static volatile WeakReference<WorkoutWidgetPlugin> activeInstance = new WeakReference<>(null);
    private static volatile String pendingAction = null;

    @Override
    public void load() {
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        WorkoutWidgetPlugin current = activeInstance.get();
        if (current == this) {
            activeInstance = new WeakReference<>(null);
        }
    }

    public static void dispatchAppAction(String action) {
        if (action == null || action.trim().isEmpty()) return;
        pendingAction = action;
        WorkoutWidgetPlugin plugin = activeInstance.get();
        if (plugin != null) {
            JSObject payload = new JSObject();
            payload.put("action", action);
            plugin.notifyListeners("widgetAction", payload);
        }
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void setLockScreenEnabled(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", true);
        WorkoutJournalStore.setLockScreenEnabled(getContext(), enabled);

        if (enabled && needsNotificationPermission()) {
            requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
            return;
        }

        WorkoutWidgetCoordinator.syncAll(getContext());
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (needsNotificationPermission()) {
            requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
            return;
        }
        WorkoutWidgetCoordinator.syncAll(getContext());
        call.resolve(buildStatusObject());
    }

    @PermissionCallback
    private void onNotificationPermissionResult(PluginCall call) {
        WorkoutWidgetCoordinator.syncAll(getContext());
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void consumePendingAction(PluginCall call) {
        String action = pendingAction;
        pendingAction = null;
        JSObject result = new JSObject();
        result.put("action", action);
        call.resolve(result);
    }

    @PluginMethod
    public void syncNow(PluginCall call) {
        WorkoutWidgetCoordinator.syncAll(getContext());
        call.resolve(buildStatusObject());
    }

    private boolean needsNotificationPermission() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && getPermissionState("notifications") != PermissionState.GRANTED;
    }

    private JSObject buildStatusObject() {
        JSObject result = new JSObject();
        result.put("lockScreenEnabled", WorkoutJournalStore.isLockScreenEnabled(getContext()));
        result.put("notificationsAllowed", WorkoutLockScreenNotifier.canPostNotifications(getContext()));
        result.put("canScheduleExactAlarms", RestTimerAlarmScheduler.canScheduleExact(getContext()));
        return result;
    }
}
