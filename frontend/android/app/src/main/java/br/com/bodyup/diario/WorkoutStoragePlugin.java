package br.com.bodyup.diario;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WorkoutStorage")
public class WorkoutStoragePlugin extends Plugin {
    private static final String JOURNAL_KEY = "body-up.journal";

    private SharedPreferences storage() {
        return getContext().getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSObject result = new JSObject();
        result.put("value", storage().getString(JOURNAL_KEY, null));
        call.resolve(result);
    }

    @PluginMethod
    public void save(PluginCall call) {
        String value = call.getString("value");
        if (value == null || !storage().edit().putString(JOURNAL_KEY, value).commit()) {
            call.reject("Não foi possível gravar o histórico no aparelho.");
            return;
        }
        call.resolve();
    }
}
