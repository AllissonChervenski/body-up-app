package br.com.bodyup.diario;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.reflect.Method;
import org.junit.Test;

public class WorkoutWidgetPluginTest {
    @Test
    public void pluginExposesExpectedCapacitorContract() throws NoSuchMethodException {
        CapacitorPlugin annotation = WorkoutWidgetPlugin.class.getAnnotation(CapacitorPlugin.class);
        assertNotNull("WorkoutWidgetPlugin deve ter @CapacitorPlugin", annotation);
        assertEquals("WorkoutWidget", annotation.name());

        String[] methods = {
                "getStatus",
                "setLockScreenEnabled",
                "requestNotificationPermission",
                "consumePendingAction",
                "syncNow"
        };
        for (String name : methods) {
            Method method = WorkoutWidgetPlugin.class.getMethod(name, PluginCall.class);
            assertTrue("Método " + name + " deve ter @PluginMethod", method.isAnnotationPresent(PluginMethod.class));
        }
    }
}
