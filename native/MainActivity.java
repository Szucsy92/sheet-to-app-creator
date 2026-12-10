// ============================================================================
// MainActivity.java – Android héj (a GitHub Actions build másolja be az appba)
// ----------------------------------------------------------------------------
// - Teljes képernyő: a rendszersávok mérete CSS-változókba kerül (--native-*).
// - Vissza gomb: ha a weboldalon van hova visszalépni (pl. a Tartály nézet
//   nyitva van), oda lép vissza, különben a rendszer szokásos módon kilép.
// - Appon belüli frissítés: window.AndroidUpdater (letöltés + rendszer-telepítő).
// A __PKG__ és __RELEASE_REPO__ helyőrzőket a build írja be.
// ============================================================================
package __PKG__;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Teljes képernyős héj (a rendszersávok mérete CSS-változókban: --native-top/bottom/left/right)
 * és appon belüli frissítés: window.AndroidUpdater (letöltés + rendszer-telepítő),
 * az állapotot a window.__onUpdateEvent(állapot, százalék, üzenet) kapja.
 */
public class MainActivity extends BridgeActivity {

    /** A repó, amelynek a kiadásaiból frissíthet az app (a build tölti ki a GITHUB_REPOSITORY-ból). */
    private static final String RELEASE_REPO = "__RELEASE_REPO__";

    // --- Állapot ---------------------------------------------------------------
    private final AtomicBoolean downloading = new AtomicBoolean(false);
    private volatile File pendingApk;

    // --- JavaScript híd: window.AndroidUpdater ---------------------------------
    public class AndroidUpdater {
        @JavascriptInterface public int currentBuild() {
            try {
                return (int) PackageInfoCompat.getLongVersionCode(getPackageManager().getPackageInfo(getPackageName(), 0));
            } catch (Exception e) { return 0; }
        }
        @JavascriptInterface public String repo() { return RELEASE_REPO; }
        @JavascriptInterface public void download(final String url) {
            if (!isTrustedUpdateUrl(url)) { notifyUpdate("ERROR", 0, "nem megbízható letöltési cím"); return; }
            if (!downloading.compareAndSet(false, true)) return;
            new Thread(() -> {
                try { downloadAndInstall(url); } finally { downloading.set(false); }
            }).start();
        }
    }

    // --- Frissítés: letöltés, engedély, telepítés ---------------------------------
    /** Csak a saját repó kiadásainak fájljai tölthetők le, https-en. */
    private static boolean isTrustedUpdateUrl(String url) {
        if (url == null) return false;
        try {
            URL u = new URL(url);
            return "https".equals(u.getProtocol()) && "github.com".equals(u.getHost())
                && u.getPath().startsWith("/" + RELEASE_REPO + "/releases/download/");
        } catch (Exception e) { return false; }
    }

    private void notifyUpdate(String state, int percent, String message) {
        final String js = "window.__onUpdateEvent&&window.__onUpdateEvent(" + JSONObject.quote(state) + "," + percent
            + "," + JSONObject.quote(message == null ? "" : message) + ")";
        runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(js, null));
    }

    private boolean mayInstall() {
        return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls();
    }

    private void launchInstall(File apk) {
        Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", apk);
        Intent install = new Intent(Intent.ACTION_VIEW)
            .setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(install);
        notifyUpdate("INSTALLING", 100, "");
    }

    /** Visszatérés az „ismeretlen források” képernyőről: a letöltött APK telepítése folytatódik. */
    @Override
    public void onResume() {
        super.onResume();
        final File apk = pendingApk;
        if (apk != null && mayInstall()) {
            pendingApk = null;
            try { launchInstall(apk); } catch (Exception e) { notifyUpdate("ERROR", 0, String.valueOf(e.getMessage())); }
        }
    }

    private void downloadAndInstall(String url) {
        File dir = new File(getCacheDir(), "updates");
        dir.mkdirs();
        File part = new File(dir, "update.apk.part");
        File apk = new File(dir, "update.apk");
        try {
            notifyUpdate("PROGRESS", 0, "");
            String current = url;
            HttpURLConnection conn = null;
            // A GitHub másik hosztra irányít át: az átirányításokat kézzel követjük (csak https)
            for (int hop = 0; hop < 8; hop++) {
                HttpURLConnection c = (HttpURLConnection) new URL(current).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                c.setRequestProperty("User-Agent", "Suruseg15C");
                c.setRequestProperty("Accept-Encoding", "identity");
                int code = c.getResponseCode();
                if (code >= 300 && code <= 399) {
                    String next = c.getHeaderField("Location");
                    c.disconnect();
                    if (next == null) throw new Exception("átirányítás cél nélkül");
                    URL target = new URL(new URL(current), next);
                    if (!"https".equals(target.getProtocol())) throw new Exception("nem biztonságos átirányítás");
                    current = target.toString();
                    continue;
                }
                if (code != 200) { c.disconnect(); throw new Exception("HTTP " + code); }
                conn = c;
                break;
            }
            if (conn == null) throw new Exception("túl sok átirányítás");
            long total = conn.getContentLengthLong();
            long done = 0;
            int lastPct = -1;
            try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(part)) {
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    done += n;
                    if (total > 0) {
                        int pct = (int) (done * 100 / total);
                        if (pct != lastPct) { lastPct = pct; notifyUpdate("PROGRESS", pct, ""); }
                    }
                }
            }
            conn.disconnect();
            if (total > 0 && done != total) throw new Exception("megszakadt letöltés");
            if (apk.exists()) apk.delete();
            if (!part.renameTo(apk)) throw new Exception("a fájl nem menthető");
            if (!mayInstall()) {
                pendingApk = apk;
                notifyUpdate("PERMISSION", 100, "");
                final Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> startActivity(settings));
                return;
            }
            final File ready = apk;
            runOnUiThread(() -> {
                try { launchInstall(ready); } catch (Exception e) { notifyUpdate("ERROR", 0, String.valueOf(e.getMessage())); }
            });
        } catch (Exception e) {
            part.delete();
            notifyUpdate("ERROR", 0, String.valueOf(e.getMessage()));
        }
    }

    // --- Indulás: teljes képernyő, híd, rendszersáv-méretek, vissza gomb ------------
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        final WebView web = getBridge().getWebView();
        web.addJavascriptInterface(new AndroidUpdater(), "AndroidUpdater");
        // Vissza gomb: előbb a weboldal előzményeiben lép vissza (pl. a teljes képernyős Tartály nézet bezárása)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (web.canGoBack()) {
                    web.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });
        final float d = getResources().getDisplayMetrics().density;
        ViewCompat.setOnApplyWindowInsetsListener(web, (v, wi) -> {
            Insets i = wi.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            String js = "(function(){var s=document.documentElement.style;"
                + "s.setProperty('--native-top','" + (i.top / d) + "px');"
                + "s.setProperty('--native-bottom','" + (i.bottom / d) + "px');"
                + "s.setProperty('--native-left','" + (i.left / d) + "px');"
                + "s.setProperty('--native-right','" + (i.right / d) + "px');})()";
            web.post(() -> web.evaluateJavascript(js, null));
            web.setTag(js);
            return WindowInsetsCompat.CONSUMED;
        });
        web.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                Object js = view.getTag();
                if (js != null) view.evaluateJavascript(js.toString(), null);
            }
        });
    }
}
