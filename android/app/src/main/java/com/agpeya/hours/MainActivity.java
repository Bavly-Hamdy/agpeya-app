package com.agpeya.hours;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;

import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // القراءة الصوتية: بلجن صغير جوّه التطبيق بيستخدم محرّك الصوت بتاع أندرويد.
        registerPlugin(AgpeyaNativePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        hideSystemBars();
        // مفيش شرايط سكرول باينة جوه التطبيق: الشاشة بتبان كصفحة كتاب مش صفحة ويب.
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.setVerticalScrollBarEnabled(false);
            webView.setHorizontalScrollBarEnabled(false);
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        // النظام بيرجّع الشريط بعد أي تفاعل؛ بنخفيه تاني أول ما التطبيق يرجع.
        if (hasFocus) hideSystemBars();
    }

    /**
     * ملء الشاشة: شريط الحالة وشريط التنقل مخفيين، وبيظهروا مؤقتًا لما المستخدم
     * يسحب من الحافة ويرجعوا يختفوا لوحدهم (immersive sticky). الـgesture bar
     * بيفضل شغال لأننا بنخفي الأشرطة مش الإيماءات.
     */
    private void hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller == null) return;
        controller.hide(WindowInsetsCompat.Type.systemBars());
        controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
