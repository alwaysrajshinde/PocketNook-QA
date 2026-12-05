package com.pocketnook.app;

import android.content.ContentResolver;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;

/**
 * Native Capacitor plugin for PocketNook Share to Expense.
 *
 * Receives Android ACTION_SEND intents (text/plain and image/*),
 * runs 100% on-device ML Kit OCR for payment screenshots, and
 * maintains a non-overwriting FIFO queue across cold and warm launches.
 */
@CapacitorPlugin(name = "ShareTarget")
public class ShareTargetPlugin extends Plugin {

    private static final long MAX_IMAGE_BYTES = 10L * 1024L * 1024L; // 10 MB safety cap
    private static final int MAX_TEXT_CHARS = 6000;
    private static final int MAX_OCR_DIM = 1024;
    private static final int MAX_PREVIEW_DIM = 280;

    private final List<JSObject> pendingShares = Collections.synchronizedList(new ArrayList<>());
    private TextRecognizer textRecognizer;

    @Override
    public void load() {
        textRecognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        if (getActivity() != null && getActivity().getIntent() != null) {
            handleSendIntent(getActivity().getIntent(), false);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (textRecognizer != null) {
            textRecognizer.close();
            textRecognizer = null;
        }
        super.handleOnDestroy();
    }

    public void handleSendIntent(Intent intent, boolean emitToJs) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) {
            return;
        }

        String mimeType = intent.getType();
        if (mimeType == null) {
            return;
        }

        // Prevent re-processing the same Android Intent instance on configuration changes
        if (intent.getBooleanExtra("pocketnook_share_consumed", false)) {
            return;
        }
        intent.putExtra("pocketnook_share_consumed", true);

        if (mimeType.startsWith("text/")) {
            String sharedText = intent.getStringExtra(Intent.EXTRA_TEXT);
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            String combined = buildCombinedText(subject, sharedText);
            if (combined.isEmpty()) {
                return;
            }

            JSObject payload = new JSObject();
            payload.put("shareId", "share_" + UUID.randomUUID().toString());
            payload.put("type", "text");
            payload.put("mimeType", mimeType);
            payload.put("text", combined);
            payload.put("receivedAt", System.currentTimeMillis());

            enqueuePayload(payload, emitToJs);
        } else if (mimeType.startsWith("image/")) {
            Uri imageUri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (imageUri == null) {
                return;
            }
            processSharedImageAsync(imageUri, mimeType, emitToJs);
        }
    }

    private String buildCombinedText(String subject, String body) {
        String s = subject != null ? subject.trim() : "";
        String b = body != null ? body.trim() : "";
        String combined = (!s.isEmpty() && !b.contains(s)) ? (s + "\n" + b) : b;
        if (combined.length() > MAX_TEXT_CHARS) {
            return combined.substring(0, MAX_TEXT_CHARS);
        }
        return combined;
    }

    private void processSharedImageAsync(Uri uri, String mimeType, boolean emitToJs) {
        final String shareId = "share_" + UUID.randomUUID().toString();
        if (emitToJs) {
            JSObject processing = new JSObject();
            processing.put("shareId", shareId);
            processing.put("type", "image");
            notifyListeners("shareProcessing", processing);
        }

        new Thread(() -> {
            JSObject payload = new JSObject();
            payload.put("shareId", shareId);
            payload.put("type", "image");
            payload.put("mimeType", mimeType);
            payload.put("receivedAt", System.currentTimeMillis());

            Bitmap ocrBitmap = null;
            try {
                ContentResolver resolver = getContext().getContentResolver();
                byte[] imageBytes = readBoundedBytes(resolver, uri);
                if (imageBytes == null || imageBytes.length == 0) {
                    payload.put("ocrText", "");
                    enqueuePayload(payload, emitToJs);
                    return;
                }

                ocrBitmap = decodeSampledBitmapFromBytes(imageBytes, MAX_OCR_DIM);
                if (ocrBitmap == null) {
                    payload.put("ocrText", "");
                    enqueuePayload(payload, emitToJs);
                    return;
                }

                InputImage inputImage = InputImage.fromBitmap(ocrBitmap, 0);
                final Bitmap bitmapToRecycle = ocrBitmap;
                ocrBitmap = null; // Owned by callback cleanup

                if (textRecognizer == null) {
                    textRecognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
                }

                textRecognizer.process(inputImage)
                    .addOnSuccessListener(visionText -> {
                        String recognized = visionText != null ? visionText.getText() : "";
                        if (recognized.length() > MAX_TEXT_CHARS) {
                            recognized = recognized.substring(0, MAX_TEXT_CHARS);
                        }
                        payload.put("ocrText", recognized);
                        String preview = createLightweightPreview(bitmapToRecycle);
                        if (preview != null) {
                            payload.put("previewDataUrl", preview);
                        }
                        bitmapToRecycle.recycle();
                        enqueuePayload(payload, emitToJs);
                    })
                    .addOnFailureListener(e -> {
                        payload.put("ocrText", "");
                        bitmapToRecycle.recycle();
                        enqueuePayload(payload, emitToJs);
                    });
            } catch (Exception e) {
                payload.put("ocrText", "");
                enqueuePayload(payload, emitToJs);
            } finally {
                if (ocrBitmap != null && !ocrBitmap.isRecycled()) {
                    ocrBitmap.recycle();
                }
            }
        }).start();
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

    private Bitmap decodeSampledBitmapFromBytes(byte[] bytes, int maxDim) {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(bytes, 0, bytes.length, bounds);

        int sampleSize = 1;
        int w = bounds.outWidth;
        int h = bounds.outHeight;
        while ((w / sampleSize) > maxDim || (h / sampleSize) > maxDim) {
            sampleSize *= 2;
        }

        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sampleSize;
        return BitmapFactory.decodeByteArray(bytes, 0, bytes.length, opts);
    }

    private String createLightweightPreview(Bitmap src) {
        if (src == null || src.isRecycled()) return null;
        Bitmap scaled = null;
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            int w = src.getWidth();
            int h = src.getHeight();
            Bitmap target = src;
            if (w > MAX_PREVIEW_DIM || h > MAX_PREVIEW_DIM) {
                float ratio = Math.min((float) MAX_PREVIEW_DIM / w, (float) MAX_PREVIEW_DIM / h);
                scaled = Bitmap.createScaledBitmap(src, Math.round(w * ratio), Math.round(h * ratio), true);
                target = scaled;
            }
            target.compress(Bitmap.CompressFormat.JPEG, 55, baos);
            return "data:image/jpeg;base64," + Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return null;
        } finally {
            if (scaled != null && scaled != src && !scaled.isRecycled()) {
                scaled.recycle();
            }
        }
    }

    private void enqueuePayload(JSObject payload, boolean emitToJs) {
        pendingShares.add(payload);
        if (emitToJs) {
            notifyListeners("shareReceived", payload);
        }
    }

    @PluginMethod
    public void getPendingShares(PluginCall call) {
        JSArray arr = new JSArray();
        synchronized (pendingShares) {
            for (JSObject obj : pendingShares) {
                arr.put(obj);
            }
        }
        JSObject ret = new JSObject();
        ret.put("shares", arr);
        call.resolve(ret);
    }

    @PluginMethod
    public void acknowledgeShare(PluginCall call) {
        String shareId = call.getString("shareId");
        if (shareId != null) {
            synchronized (pendingShares) {
                Iterator<JSObject> it = pendingShares.iterator();
                while (it.hasNext()) {
                    JSObject item = it.next();
                    if (shareId.equals(item.getString("shareId"))) {
                        it.remove();
                        break;
                    }
                }
            }
        }
        call.resolve();
    }
}
