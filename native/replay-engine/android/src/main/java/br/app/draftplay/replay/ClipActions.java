package br.app.draftplay.replay;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Ações que o usuário dispara sobre um clipe pronto: assistir, compartilhar e exportar para a galeria.
 * Nenhuma delas acontece sozinha: o vídeo só sai do app por escolha explícita (diretriz, seção 9).
 */
final class ClipActions {
    private ClipActions() {
    }

    static void play(Context ctx, File clip) {
        Intent i = new Intent(ctx, ReplayPlayerActivity.class)
                .putExtra(ReplayPlayerActivity.EXTRA_PATH, clip.getAbsolutePath())
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(i);
    }

    static void share(Context ctx, File clip, String title) {
        Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".replay.fileprovider", clip);
        Intent send = new Intent(Intent.ACTION_SEND)
                .setType("video/mp4")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        Intent chooser = Intent.createChooser(send, title != null ? title : "Compartilhar replay")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(chooser);
    }

    /** Copia o clipe para Movies/DraftPlay (galeria). Requer Android 10+ (sem permissão extra). */
    static String exportToGallery(Context ctx, File clip, String displayName) throws IOException {
        if (Build.VERSION.SDK_INT < 29) {
            throw new IOException("Exportar para a galeria exige Android 10 ou superior. Use Compartilhar.");
        }
        ContentResolver resolver = ctx.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Video.Media.DISPLAY_NAME, displayName);
        v.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
        v.put(MediaStore.Video.Media.RELATIVE_PATH, "Movies/DraftPlay");
        v.put(MediaStore.Video.Media.IS_PENDING, 1);
        Uri uri = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new IOException("Não foi possível criar o arquivo na galeria.");
        try (InputStream in = new FileInputStream(clip); OutputStream out = resolver.openOutputStream(uri)) {
            if (out == null) throw new IOException("Não foi possível gravar na galeria.");
            byte[] buf = new byte[256 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        } catch (IOException e) {
            resolver.delete(uri, null, null);
            throw e;
        }
        ContentValues done = new ContentValues();
        done.put(MediaStore.Video.Media.IS_PENDING, 0);
        resolver.update(uri, done, null, null);
        return uri.toString();
    }
}
