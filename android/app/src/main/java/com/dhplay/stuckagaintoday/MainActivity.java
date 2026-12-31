package com.dhplay.stuckagaintoday;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // The game keeps an "inGame" history entry while a panel is open (src/ui/backstep.ts).
    // After a back press closes one panel, the game pushes that entry again without a user gesture.
    // WebView.canGoBack() skips such entries, so ask the page first instead of trusting canGoBack().
    private static final String BACK_IN_GAME =
        "(function(){var s=history.state;if(s&&s.inGame){history.back();return true}return false})()";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null) {
                    leave(this);
                    return;
                }
                WebView webView = getBridge().getWebView();
                webView.evaluateJavascript(BACK_IN_GAME, closed -> {
                    if ("true".equals(closed)) return;
                    if (webView.canGoBack()) {
                        webView.goBack();
                        return;
                    }
                    leave(this);
                });
            }
        });
    }

    private void leave(OnBackPressedCallback callback) {
        callback.setEnabled(false);
        try {
            getOnBackPressedDispatcher().onBackPressed();
        } finally {
            callback.setEnabled(true);
        }
    }
}
