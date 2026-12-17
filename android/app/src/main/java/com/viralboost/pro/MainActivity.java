package com.viralboost.pro;

import android.Manifest;
import android.accounts.AccountManager;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.telephony.SubscriptionInfo;
import android.telephony.SubscriptionManager;
import android.telephony.TelephonyManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends AppCompatActivity {

    private static final String APP_ASSET_HOST = "appassets.androidplatform.net";
    private static final String ENTRY_URL =
            "https://appassets.androidplatform.net/assets/public/index.html";

    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private final ExecutorService networkExecutor = Executors.newCachedThreadPool();

    @Nullable
    private ValueCallback<Uri[]> filePathCallback;

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
            registerForActivityResult(
                    new ActivityResultContracts.StartActivityForResult(),
                    result -> {
                        if (filePathCallback == null) return;
                        Uri[] results = null;
                        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                            Intent data = result.getData();
                            if (data.getClipData() != null) {
                                int count = data.getClipData().getItemCount();
                                results = new Uri[count];
                                for (int i = 0; i < count; i++) {
                                    results[i] = data.getClipData().getItemAt(i).getUri();
                                }
                            } else if (data.getData() != null) {
                                results = new Uri[]{data.getData()};
                            }
                        }
                        filePathCallback.onReceiveValue(results);
                        filePathCallback = null;
                    });

    private final ActivityResultLauncher<String> notificationPermissionLauncher =
            registerForActivityResult(
                    new ActivityResultContracts.RequestPermission(),
                    granted -> {
                        // Notification permission result handled cleanly
                    });

    private final ActivityResultLauncher<Intent> googleAccountLauncher =
            registerForActivityResult(
                    new ActivityResultContracts.StartActivityForResult(),
                    result -> {
                        String pickedEmail = "";
                        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                            String acc = result.getData().getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
                            if (acc != null) {
                                pickedEmail = acc.trim();
                            }
                        }
                        final String safeEmail = JSONObject.quote(pickedEmail);
                        runOnUiThread(() -> {
                            if (webView != null) {
                                webView.evaluateJavascript(
                                        "window.__onAndroidGoogleAccount && window.__onAndroidGoogleAccount("
                                                + safeEmail
                                                + ");",
                                        null);
                            }
                        });
                    });

    private final ActivityResultLauncher<String[]> phoneNumberPermissionLauncher =
            registerForActivityResult(
                    new ActivityResultContracts.RequestMultiplePermissions(),
                    results -> emitSimNumbersToWeb());

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        PushAlarmReceiver.createNotificationChannel(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS);
            }
        }

        webView = new WebView(this);
        setContentView(webView);

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(APP_ASSET_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString() + " ViralBoostAPK/3.5");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (APP_ASSET_HOST.equalsIgnoreCase(uri.getHost())
                        && "/api/social/image".equals(uri.getPath())) {
                    return proxySocialImage(uri.getQueryParameter("url"));
                }
                return assetLoader.shouldInterceptRequest(uri);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if (APP_ASSET_HOST.equalsIgnoreCase(host)) {
                    return false;
                }
                openExternalUri(uri);
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(
                    WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView.HitTestResult hit = view.getHitTestResult();
                String extra = hit != null ? hit.getExtra() : null;
                if (extra != null && (extra.startsWith("http://") || extra.startsWith("https://"))) {
                    openExternalUri(Uri.parse(extra));
                    return false;
                }
                WebView tempWebView = new WebView(MainActivity.this);
                tempWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView wv, WebResourceRequest req) {
                        openExternalUri(req.getUrl());
                        wv.destroy();
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(tempWebView);
                resultMsg.sendToTarget();
                return true;
            }

            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    fileChooserLauncher.launch(intent);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(ENTRY_URL);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        networkExecutor.shutdownNow();
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    private void openExternalUri(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception ignored) {
            // No handler available on device
        }
    }

    private boolean hasPhoneNumberPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return ContextCompat.checkSelfPermission(this, Manifest.permission.READ_PHONE_NUMBERS)
                    == PackageManager.PERMISSION_GRANTED;
        }
        return ContextCompat.checkSelfPermission(this, Manifest.permission.READ_PHONE_STATE)
                == PackageManager.PERMISSION_GRANTED;
    }

    private String normalizeSimPhone(@Nullable String raw) {
        if (raw == null) return "";
        String cleaned = raw.replaceAll("[^0-9+]", "");
        if (cleaned.startsWith("+880") && cleaned.length() == 14) {
            return "0" + cleaned.substring(4);
        }
        if (cleaned.startsWith("8801") && cleaned.length() == 13) {
            return "0" + cleaned.substring(3);
        }
        return cleaned;
    }

    @SuppressLint({"MissingPermission", "HardwareIds"})
    private void emitSimNumbersToWeb() {
        JSONArray list = new JSONArray();
        Set<String> seen = new LinkedHashSet<>();

        if (hasPhoneNumberPermission()) {
            try {
                SubscriptionManager subMgr =
                        (SubscriptionManager) getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE);
                TelephonyManager telMgr =
                        (TelephonyManager) getSystemService(Context.TELEPHONY_SERVICE);

                if (subMgr != null) {
                    List<SubscriptionInfo> infos = subMgr.getActiveSubscriptionInfoList();
                    if (infos != null) {
                        for (SubscriptionInfo info : infos) {
                            if (info == null) continue;
                            String rawNum = "";
                            int subId = info.getSubscriptionId();
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                try {
                                    rawNum = subMgr.getPhoneNumber(subId);
                                } catch (Exception ignored) {
                                    // Fallback below
                                }
                            }
                            if (rawNum == null || rawNum.trim().isEmpty()) {
                                rawNum = info.getNumber();
                            }
                            if ((rawNum == null || rawNum.trim().isEmpty())
                                    && telMgr != null
                                    && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                                try {
                                    TelephonyManager subTel = telMgr.createForSubscriptionId(subId);
                                    if (subTel != null) {
                                        rawNum = subTel.getLine1Number();
                                    }
                                } catch (Exception ignored) {
                                    // Ignore per-sub fallback error
                                }
                            }
                            String normalized = normalizeSimPhone(rawNum);
                            if (normalized.length() >= 6 && seen.add(normalized)) {
                                JSONObject obj = new JSONObject();
                                int slotNum = info.getSimSlotIndex() >= 0
                                        ? info.getSimSlotIndex() + 1
                                        : (list.length() + 1);
                                CharSequence carrierSeq = info.getCarrierName();
                                String carrier = carrierSeq != null ? carrierSeq.toString().trim() : "";
                                obj.put("slot", "SIM " + slotNum);
                                obj.put("carrier", carrier);
                                obj.put("number", normalized);
                                list.put(obj);
                            }
                        }
                    }
                }

                if (list.length() == 0 && telMgr != null) {
                    String fallbackRaw = telMgr.getLine1Number();
                    String normalized = normalizeSimPhone(fallbackRaw);
                    if (normalized.length() >= 6 && seen.add(normalized)) {
                        JSONObject obj = new JSONObject();
                        String carrier = telMgr.getNetworkOperatorName() != null
                                ? telMgr.getNetworkOperatorName().trim()
                                : "";
                        obj.put("slot", "SIM 1");
                        obj.put("carrier", carrier);
                        obj.put("number", normalized);
                        list.put(obj);
                    }
                }
            } catch (Exception ignored) {
                // Ignore permission or telephony read errors cleanly
            }
        }

        final String payloadLiteral = JSONObject.quote(list.toString());
        runOnUiThread(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__onAndroidSimNumbers && window.__onAndroidSimNumbers("
                                + payloadLiteral
                                + ");",
                        null);
            }
        });
    }

    private boolean isAllowedSocialImageHost(URL parsed) {
        if (!"https".equalsIgnoreCase(parsed.getProtocol())) return false;
        if (parsed.getUserInfo() != null && !parsed.getUserInfo().isEmpty()) return false;
        String host = parsed.getHost().toLowerCase(Locale.US);
        String[] suffixes = new String[]{
                ".tiktokcdn.com",
                ".tiktokcdn-us.com",
                ".tiktokcdn-eu.com",
                ".tiktokv.com",
                ".ibytedtos.com",
                ".byteoversea.com",
                ".fbcdn.net",
                ".fbsbx.com"
        };
        for (String s : suffixes) {
            if (host.endsWith(s)) return true;
        }
        return "www.tiktok.com".equals(host) && "/api/img/".equals(parsed.getPath());
    }

    @Nullable
    private WebResourceResponse proxySocialImage(@Nullable String rawUrl) {
        if (rawUrl == null || rawUrl.trim().isEmpty()) return null;
        HttpURLConnection conn = null;
        try {
            URL parsed = new URL(rawUrl.trim());
            if (!isAllowedSocialImageHost(parsed)) return null;
            conn = (HttpURLConnection) parsed.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            if ("www.tiktok.com".equalsIgnoreCase(parsed.getHost())) {
                conn.setRequestProperty("User-Agent", "Googlebot/2.1 (+http://www.google.com/bot.html)");
            } else {
                conn.setRequestProperty(
                        "User-Agent",
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36");
                conn.setRequestProperty("Referer", "https://www.tiktok.com/");
            }
            int code = conn.getResponseCode();
            String contentType = conn.getContentType();
            if (code >= 200 && code < 300 && contentType != null && contentType.startsWith("image/")) {
                byte[] bytes = readAllBytes(conn.getInputStream(), 4 * 1024 * 1024);
                String mime = contentType.split(";")[0].trim();
                return new WebResourceResponse(mime, null, new java.io.ByteArrayInputStream(bytes));
            }
        } catch (Exception ignored) {
            // Fall through to 404
        } finally {
            if (conn != null) conn.disconnect();
        }
        return null;
    }

    private static byte[] readAllBytes(InputStream is, int maxBytes) throws Exception {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] chunk = new byte[8192];
        int total = 0;
        int n;
        while ((n = is.read(chunk)) != -1) {
            total += n;
            if (total > maxBytes) break;
            buffer.write(chunk, 0, n);
        }
        return buffer.toByteArray();
    }

    private final class AndroidBridge {
        @JavascriptInterface
        public void httpGetAsync(final String requestId, final String urlStr, final String userAgent) {
            networkExecutor.execute(() -> {
                JSONObject resJson = new JSONObject();
                HttpURLConnection conn = null;
                try {
                    URL url = new URL(urlStr);
                    if (!"https".equalsIgnoreCase(url.getProtocol())) {
                        resJson.put("ok", false);
                        resJson.put("status", 400);
                        resJson.put("body", "");
                    } else {
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(9000);
                        conn.setReadTimeout(9000);
                        if (userAgent != null && !userAgent.isEmpty()) {
                            conn.setRequestProperty("User-Agent", userAgent);
                        }
                        conn.setRequestProperty("Accept", "text/html,application/json,application/xhtml+xml");
                        int status = conn.getResponseCode();
                        InputStream stream = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
                        String body = stream != null
                                ? new String(readAllBytes(stream, 2 * 1024 * 1024), StandardCharsets.UTF_8)
                                : "";
                        resJson.put("ok", status >= 200 && status < 300);
                        resJson.put("status", status);
                        resJson.put("body", body);
                    }
                } catch (Exception e) {
                    try {
                        resJson.put("ok", false);
                        resJson.put("status", 502);
                        resJson.put("body", "");
                    } catch (Exception ignored) {
                        // Ignore
                    }
                } finally {
                    if (conn != null) conn.disconnect();
                }

                final String payloadLiteral = JSONObject.quote(resJson.toString());
                final String reqLiteral = JSONObject.quote(requestId);
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "window.__onAndroidHttp && window.__onAndroidHttp("
                                        + reqLiteral
                                        + ", "
                                        + payloadLiteral
                                        + ");",
                                null);
                    }
                });
            });
        }

        @JavascriptInterface
        public void schedulePushNotifications(final String alarmsJson) {
            PushAlarmReceiver.scheduleAllFromJson(getApplicationContext(), alarmsJson);
        }

        @JavascriptInterface
        public void showNotificationNow(final String id, final String title, final String message) {
            PushAlarmReceiver.showImmediateNotification(getApplicationContext(), id, title, message);
        }

        @JavascriptInterface
        public void chooseGoogleAccount() {
            runOnUiThread(() -> {
                try {
                    Intent intent = AccountManager.newChooseAccountIntent(
                            null,
                            null,
                            new String[]{"com.google"},
                            null,
                            null,
                            null,
                            null);
                    googleAccountLauncher.launch(intent);
                } catch (Exception ignored) {
                    // Device has no Google account chooser available
                }
            });
        }

        @JavascriptInterface
        public void requestSimPhoneNumbers(final boolean askPermission) {
            runOnUiThread(() -> {
                if (hasPhoneNumberPermission()) {
                    emitSimNumbersToWeb();
                } else if (askPermission) {
                    List<String> perms = new ArrayList<>();
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        perms.add(Manifest.permission.READ_PHONE_NUMBERS);
                    } else {
                        perms.add(Manifest.permission.READ_PHONE_STATE);
                    }
                    phoneNumberPermissionLauncher.launch(perms.toArray(new String[0]));
                } else {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "window.__onAndroidSimNumbers && window.__onAndroidSimNumbers('[]');",
                                null);
                    }
                }
            });
        }
        @JavascriptInterface
        public void saveUserAvatar(final String userId, final String dataUrl) {
            if (userId == null || userId.trim().isEmpty() || dataUrl == null || dataUrl.trim().isEmpty()) {
                return;
            }
            try {
                getSharedPreferences("vb_user_avatars", Context.MODE_PRIVATE)
                        .edit()
                        .putString("avatar_" + userId.trim(), dataUrl)
                        .apply();
            } catch (Exception ignored) {
                // Ignore preference write failure
            }
        }

        @JavascriptInterface
        public String getUserAvatar(final String userId) {
            if (userId == null || userId.trim().isEmpty()) return "";
            try {
                String saved = getSharedPreferences("vb_user_avatars", Context.MODE_PRIVATE)
                        .getString("avatar_" + userId.trim(), "");
                return saved != null ? saved : "";
            } catch (Exception ignored) {
                return "";
            }
        }
    }
}
