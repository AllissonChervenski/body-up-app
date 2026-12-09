package br.com.bodyup.diario;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WorkoutStoragePlugin.class);
        registerPlugin(StorySharePlugin.class);
        registerPlugin(WorkoutWidgetPlugin.class);
        super.onCreate(savedInstanceState);
        handleWidgetIntent(getIntent());
        WorkoutWidgetCoordinator.syncAll(this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWidgetIntent(intent);
    }

    private void handleWidgetIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra(WorkoutWidgetIntents.EXTRA_WIDGET_ACTION);
        if (action != null && !action.trim().isEmpty()) {
            intent.removeExtra(WorkoutWidgetIntents.EXTRA_WIDGET_ACTION);
            WorkoutWidgetPlugin.dispatchAppAction(action);
        }
    }
}
