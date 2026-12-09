package br.com.bodyup.diario;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;

@CapacitorPlugin(name = "WorkoutStorage")
public class WorkoutStoragePlugin extends Plugin {
    private static volatile WeakReference<WorkoutStoragePlugin> activeInstance = new WeakReference<>(null);

    @Override
    public void load() {
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        WorkoutStoragePlugin current = activeInstance.get();
        if (current == this) {
            activeInstance = new WeakReference<>(null);
        }
    }

    public static void notifyNativeJournalChanged(long revision) {
        WorkoutStoragePlugin plugin = activeInstance.get();
        if (plugin == null) return;
        JSObject payload = new JSObject();
        payload.put("revision", revision);
        plugin.notifyListeners("journalUpdated", payload);
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSObject result = new JSObject();
        result.put("value", WorkoutJournalStore.readJournalRaw(getContext()));
        result.put("revision", WorkoutJournalStore.getRevision(getContext()));
        call.resolve(result);
    }

    @PluginMethod
    public void save(PluginCall call) {
        String value = call.getString("value");
        if (value == null || !WorkoutJournalStore.writeJournalRaw(getContext(), value)) {
            call.reject("Não foi possível gravar o histórico no aparelho.");
            return;
        }
        WorkoutWidgetCoordinator.syncAll(getContext());
        call.resolve();
    }
}
