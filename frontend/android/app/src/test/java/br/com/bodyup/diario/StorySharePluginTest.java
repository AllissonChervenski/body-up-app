package br.com.bodyup.diario;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.reflect.Method;
import org.junit.Test;

public class StorySharePluginTest {
    @Test
    public void pluginExposesExpectedCapacitorContract() throws NoSuchMethodException {
        CapacitorPlugin annotation = StorySharePlugin.class.getAnnotation(CapacitorPlugin.class);
        assertNotNull("StorySharePlugin deve ter @CapacitorPlugin", annotation);
        assertEquals("StoryShare", annotation.name());

        Method shareMethod = StorySharePlugin.class.getMethod("shareStory", PluginCall.class);
        assertTrue(shareMethod.isAnnotationPresent(PluginMethod.class));

        Method saveMethod = StorySharePlugin.class.getMethod("saveToGallery", PluginCall.class);
        assertTrue(saveMethod.isAnnotationPresent(PluginMethod.class));
    }

    @Test
    public void sanitizeFilenameNormalizesUnsafeCharactersAndExtension() {
        assertEquals("body-up-story.png", StorySharePlugin.sanitizeFilename(null));
        assertEquals("story-treino.png", StorySharePlugin.sanitizeFilename("../story treino"));
        assertEquals("treino-a.png", StorySharePlugin.sanitizeFilename("treino-a.png"));
    }
}
