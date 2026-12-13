package com.agpeya.hours;

import android.content.Intent;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

/**
 * تسجيل الدخول بجوجل بشكل native.
 *
 * جوجل بترفض شاشة الدخول جوه WebView (الخطأ: «Access blocked»)، فالطريق
 * الوحيد على أندرويد إن الشاشة تفتح من خدمات جوجل بلاي نفسها. البلجن بيرجّع
 * `idToken` بس، والواجهة هي اللي بتبادله بجلسة فايربيز.
 *
 * معرّف العميل بييجي من الواجهة (مش مكتوب هنا مرتين)، ومفيش أي حاجة بتتخزن
 * على الجهاز ولا بتتبعت لأي مكان غير جوجل وفايربيز.
 */
@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {

    @PluginMethod
    public void signIn(PluginCall call) {
        String clientId = call.getString("serverClientId");
        if (clientId == null || clientId.isEmpty()) {
            call.reject("no-client-id");
            return;
        }
        GoogleSignInOptions options = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(clientId)
                .requestEmail()
                .build();
        GoogleSignInClient client = GoogleSignIn.getClient(getActivity(), options);
        Intent intent = client.getSignInIntent();
        startActivityForResult(call, intent, "handleSignInResult");
    }

    @ActivityCallback
    private void handleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result == null || result.getData() == null) {
            call.reject("google-signin-cancelled");
            return;
        }
        try {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(result.getData());
            GoogleSignInAccount account = task.getResult(ApiException.class);
            String idToken = account == null ? null : account.getIdToken();
            if (idToken == null) {
                call.reject("no-id-token");
                return;
            }
            JSObject payload = new JSObject();
            payload.put("idToken", idToken);
            payload.put("email", account.getEmail());
            call.resolve(payload);
        } catch (ApiException error) {
            call.reject("google-signin-failed:" + error.getStatusCode(), error);
        }
    }
}
