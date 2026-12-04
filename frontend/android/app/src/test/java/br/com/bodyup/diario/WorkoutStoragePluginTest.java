package br.com.bodyup.diario;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.reflect.Method;
import org.junit.Test;

public class WorkoutStoragePluginTest {
    @Test
    public void pluginExposesExpectedCapacitorContract() throws NoSuchMethodException {
        CapacitorPlugin annotation = WorkoutStoragePlugin.class.getAnnotation(CapacitorPlugin.class);
        assertNotNull("WorkoutStoragePlugin deve ter @CapacitorPlugin", annotation);
        assertEquals("WorkoutStorage", annotation.name());

        Method readMethod = WorkoutStoragePlugin.class.getMethod("read", PluginCall.class);
        assertTrue(readMethod.isAnnotationPresent(PluginMethod.class));

        Method saveMethod = WorkoutStoragePlugin.class.getMethod("save", PluginCall.class);
        assertTrue(saveMethod.isAnnotationPresent(PluginMethod.class));
    }
}
