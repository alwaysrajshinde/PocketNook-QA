package com.pocketnook.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Dedicated translucent receiver for Android ACTION_SEND intents.
 *
 * Captures shared text (and any caption accompanying an image) plus bounded
 * image bytes from EXTRA_STREAM or ClipData while caller URI permissions are
 * active, then launches MainActivity in PocketNook's own task stack.
 */
public class ShareReceiverActivity extends Activity {

    private static final long MAX_IMAGE_BYTES = 12L * 1024L * 1024L; // 12 MB

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Intent intent = getIntent();
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            String mimeType = intent.getType();
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            String extraText = intent.getStringExtra(Intent.EXTRA_TEXT);

            if (mimeType != null && mimeType.startsWith("image/")) {
                Uri imageUri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (imageUri == null && intent.getClipData() != null && intent.getClipData().getItemCount() > 0) {
                    ClipData.Item item = intent.getClipData().getItemAt(0);
                    if (item != null) imageUri = item.getUri();
                }
                if (imageUri != null) {
                    byte[] bytes = readBoundedBytes(getContentResolver(), imageUri);
                    ShareTargetPlugin.enqueueSharedImageBytes(getApplicationContext(), bytes, mimeType, subject, extraText);
                } else if (extraText != null && !extraText.trim().isEmpty()) {
                    ShareTargetPlugin.enqueueSharedText(subject, extraText, "text/plain");
                }
            } else {
                ShareTargetPlugin.enqueueSharedText(subject, extraText, mimeType);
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
