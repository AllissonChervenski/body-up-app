package br.com.bodyup.diario;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(name = "StoryShare")
public class StorySharePlugin extends Plugin {
    private static final String INSTAGRAM_PACKAGE = "com.instagram.android";
    private static final String INSTAGRAM_STORY_ACTION = "com.instagram.share.ADD_TO_STORY";

    static String sanitizeFilename(String raw) {
        String trimmed = raw == null ? "" : raw.trim();
        if (trimmed.toLowerCase().endsWith(".png")) {
            trimmed = trimmed.substring(0, trimmed.length() - 4);
        }
        String stem = trimmed.replaceAll("[^a-zA-Z0-9_-]+", "-").replaceAll("^-+|-+$", "");
        if (stem.isEmpty()) {
            stem = "body-up-story";
        }
        return stem + ".png";
    }

    private byte[] decodeImage(PluginCall call) {
        String base64 = call.getString("base64");
        if (base64 == null || base64.isEmpty()) {
            call.reject("Imagem do Story ausente.");
            return null;
        }
        try {
            return Base64.decode(base64, Base64.DEFAULT);
        } catch (IllegalArgumentException ex) {
            call.reject("Imagem do Story inválida.", ex);
            return null;
        }
    }

    private File writeCacheFile(Context context, String filename, byte[] bytes) throws IOException {
        File dir = new File(context.getCacheDir(), "stories");
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Não foi possível criar diretório temporário.");
        }
        File outFile = new File(dir, filename);
        try (FileOutputStream out = new FileOutputStream(outFile)) {
            out.write(bytes);
        }
        return outFile;
    }

    @PluginMethod
    public void shareStory(PluginCall call) {
        byte[] bytes = decodeImage(call);
        if (bytes == null) return;
        String filename = sanitizeFilename(call.getString("filename"));
        boolean preferInstagram = call.getBoolean("preferInstagram", true);

        Context context = getContext();
        try {
            File file = writeCacheFile(context, filename, bytes);
            Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", file);

            if (preferInstagram) {
                Intent instagramIntent = new Intent(INSTAGRAM_STORY_ACTION);
                instagramIntent.setDataAndType(uri, "image/png");
                instagramIntent.setFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                if (context.getPackageManager().resolveActivity(instagramIntent, 0) != null) {
                    context.grantUriPermission(INSTAGRAM_PACKAGE, uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    getActivity().startActivity(instagramIntent);
                    JSObject result = new JSObject();
                    result.put("shared", true);
                    result.put("target", "instagram");
                    call.resolve(result);
                    return;
                }
            }

            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType("image/png");
            sendIntent.putExtra(Intent.EXTRA_STREAM, uri);
            sendIntent.setClipData(ClipData.newRawUri("Body Up Story", uri));
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(sendIntent, "Compartilhar Story");
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(chooser);

            JSObject result = new JSObject();
            result.put("shared", true);
            result.put("target", "chooser");
            call.resolve(result);
        } catch (Exception ex) {
            call.reject("Não foi possível compartilhar o Story.", ex);
        }
    }

    @PluginMethod
    public void saveToGallery(PluginCall call) {
        byte[] bytes = decodeImage(call);
        if (bytes == null) return;
        String filename = sanitizeFilename(call.getString("filename"));
        Context context = getContext();

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = context.getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/BodyUp");
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);

                Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("Não foi possível salvar a imagem na galeria.");
                    return;
                }
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) {
                        resolver.delete(uri, null, null);
                        call.reject("Não foi possível gravar os dados da imagem.");
                        return;
                    }
                    out.write(bytes);
                }
                values.clear();
                values.put(MediaStore.MediaColumns.IS_PENDING, 0);
                resolver.update(uri, values, null, null);

                JSObject result = new JSObject();
                result.put("saved", true);
                result.put("uri", uri.toString());
                result.put("location", "Pictures/BodyUp/" + filename);
                call.resolve(result);
                return;
            }

            File picturesDir = context.getExternalFilesDir(Environment.DIRECTORY_PICTURES);
            if (picturesDir == null) {
                call.reject("Diretório de imagens indisponível.");
                return;
            }
            File outFile = new File(picturesDir, filename);
            try (FileOutputStream out = new FileOutputStream(outFile)) {
                out.write(bytes);
            }
            JSObject result = new JSObject();
            result.put("saved", true);
            result.put("uri", outFile.getAbsolutePath());
            result.put("location", outFile.getAbsolutePath());
            call.resolve(result);
        } catch (Exception ex) {
            call.reject("Não foi possível salvar o Story na galeria.", ex);
        }
    }
}
