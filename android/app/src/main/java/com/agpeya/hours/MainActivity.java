package com.agpeya.hours;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // بلجن فحص التوقيع لازم يتسجل قبل ما الجسر يقوم.
        registerPlugin(AppSignaturePlugin.class);
        registerPlugin(GoogleAuthPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        hideSystemBars();
        // مفيش شرايط سكرول باينة جوه التطبيق: الشاشة بتبان كصفحة كتاب مش صفحة ويب.
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.setVerticalScrollBarEnabled(false);
            webView.setHorizontalScrollBarEnabled(false);
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            hardenWebView(webView);
            applySystemFontScale(webView);
        }
    }

    /**
     * تكبير خط النظام: أندرويد بيسمح للمستخدم يكبّر الخط من إعدادات الجهاز.
     * الـWebView مش بياخد الإعداد ده لوحده، فبنمرّره كـtextZoom عشان اللي بيحتاج
     * خط أكبر يلاقيه في التطبيق زي أي تطبيق تاني. عندنا حد أقصى وأدنى عشان
     * التصميم ما يتكسّرش على الإعدادات المتطرفة.
     */
    private void applySystemFontScale(WebView webView) {
        float scale = getResources().getConfiguration().fontScale;
        float clamped = Math.max(0.85f, Math.min(1.6f, scale));
        webView.getSettings().setTextZoom(Math.round(clamped * 100f));
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) applySystemFontScale(webView);
    }

    /**
     * تشديد الـWebView: التطبيق بيحمّل صفحته من أصوله هو بس، فمفيش أي سبب
     * يسمح له يقرأ ملفات الجهاز، ولا يفتح نوافذ، ولا يخلط محتوى غير مشفّر،
     * ولا يشتغل بالتصحيح. المحتوى نفسه محلي بالكامل.
     */
    private void hardenWebView(WebView webView) {
        WebSettings settings = webView.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setGeolocationEnabled(false);
        settings.setSaveFormData(false);
        // الواجهة محتاجة JavaScript، والمواضع والملاحظات محتاجة DOM storage؛
        // الباقي كله مقفول فوق.
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        WebView.setWebContentsDebuggingEnabled(false);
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
