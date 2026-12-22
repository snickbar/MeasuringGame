package com.vazostudios.sizeemup;

import android.os.Bundle;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import com.google.firebase.crashlytics.FirebaseCrashlytics;

public class MainActivity extends BridgeActivity {
  // Static so it survives recreate(): a second renderer death soon after a restart must not loop.
  private static long lastRendererDeath = 0;

  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(RoomQrScannerPlugin.class);
    super.onCreate(savedInstanceState);
    recoverFromRendererDeath();
    // Back (button or swipe) is not handled here: @capacitor/app passes it to the game as "backButton" and never
    // closes the app itself. The game decides what it does (goBack in index.html).
  }

  // The game is drawn by a separate WebView renderer process. Unhandled, its death takes the whole app down
  // and Crashlytics records nothing. Record it, then rebuild the screen so the player gets the game back.
  private void recoverFromRendererDeath() {
    getBridge().addWebViewListener(new WebViewListener() {
      @Override
      public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
        boolean crashed = android.os.Build.VERSION.SDK_INT >= 26 && detail.didCrash();
        try {
          FirebaseCrashlytics.getInstance().recordException(new RuntimeException(
            crashed ? "WebView renderer crashed" : "WebView renderer killed by the system"));
        } catch (RuntimeException ignored) { /* a build without google-services.json has no Crashlytics */ }
        long now = SystemClock.elapsedRealtime();
        if (lastRendererDeath != 0 && now - lastRendererDeath < 60000) return false;
        lastRendererDeath = now;
        // The dead WebView can never be used again.
        if (webView.getParent() instanceof ViewGroup) ((ViewGroup) webView.getParent()).removeView(webView);
        webView.destroy();
        recreate();
        return true;
      }
    });
  }
}
