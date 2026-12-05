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
 * Supports text/plain, text/*, image/*, and generic wildcard MIME shares used by
 * Paytm, PhonePe, GPay, Kotak Bank, and other Indian banking/UPI apps.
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

            Uri streamUri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (streamUri == null && intent.getClipData() != null && intent.getClipData().getItemCount() > 0) {
                ClipData.Item item = intent.getClipData().getItemAt(0);
                if (item != null) {
                    streamUri = item.getUri();
                    if ((extraText == null || extraText.trim().isEmpty()) && item.getText() != null) {
                        extraText = item.getText().toString();
                    }
                }
            }

            ContentResolver resolver = getContentResolver();
            String resolvedMime = (streamUri != null && (mimeType == null || "*/*".equals(mimeType)))
                ? resolver.getType(streamUri)
                : mimeType;

            boolean isImage = streamUri != null && (
                (resolvedMime != null && resolvedMime.startsWith("image/")) ||
                (mimeType != null && mimeType.startsWith("image/")) ||
                resolvedMime == null
            );

            if (isImage) {
                byte[] bytes = readBoundedBytes(resolver, streamUri);
                if (bytes != null && bytes.length > 0) {
                    ShareTargetPlugin.enqueueSharedImageBytes(getApplicationContext(), bytes, resolvedMime != null ? resolvedMime : "image/*", subject, extraText);
                } else if (extraText != null && !extraText.trim().isEmpty()) {
                    ShareTargetPlugin.enqueueSharedText(subject, extraText, "text/plain");
                }
            } else if (extraText != null && !extraText.trim().isEmpty()) {
                ShareTargetPlugin.enqueueSharedText(subject, extraText, resolvedMime != null ? resolvedMime : "text/plain");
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
