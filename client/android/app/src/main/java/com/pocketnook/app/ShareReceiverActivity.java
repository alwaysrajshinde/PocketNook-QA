package com.pocketnook.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Dedicated translucent receiver for Android ACTION_SEND intents.
 *
 * Reads the shared text or bounded image bytes while the caller's temporary
 * URI permission is valid, queues the payload into ShareTargetPlugin, and
 * launches MainActivity into PocketNook's own task stack (never trapped
 * inside the sender app's task).
 */
public class ShareReceiverActivity extends Activity {

    private static final long MAX_IMAGE_BYTES = 10L * 1024L * 1024L; // 10 MB

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Intent intent = getIntent();
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            String mimeType = intent.getType();
            if (mimeType != null) {
                if (mimeType.startsWith("text/")) {
                    String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
                    String text = intent.getStringExtra(Intent.EXTRA_TEXT);
                    ShareTargetPlugin.enqueueSharedText(subject, text, mimeType);
                } else if (mimeType.startsWith("image/")) {
                    Uri imageUri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
                    if (imageUri != null) {
                        byte[] bytes = readBoundedBytes(getContentResolver(), imageUri);
                        ShareTargetPlugin.enqueueSharedImageBytes(getApplicationContext(), bytes, mimeType);
                    }
                }
            }
        }

        Intent launchIntent = new Intent(this, MainActivity.class);
        launchIntent.setAction(Intent.ACTION_MAIN);
        launchIntent.addCategory(Intent.CATEGORY_LAUNCHER);
        launchIntent.addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK |
            Intent.FLAG_ACTIVITY_CLEAR_TOP |
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        );
        startActivity(launchIntent);
        finish();
    }

    private byte[] readBoundedBytes(ContentResolver resolver, Uri uri) {
        try (InputStream is = resolver.openInputStream(uri);
             ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
            if (is == null) return null;
            byte[] chunk = new byte[16384];
            long total = 0;
            int read;
            while ((read = is.read(chunk)) != -1) {
                total += read;
                if (total > MAX_IMAGE_BYTES) {
                    return null;
                }
                buffer.write(chunk, 0, read);
            }
            return buffer.toByteArray();
        } catch (Exception e) {
            return null;
        }
    }
}
