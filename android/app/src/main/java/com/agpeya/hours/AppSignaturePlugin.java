package com.agpeya.hours;

import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.security.MessageDigest;

/**
 * بصمة شهادة التوقيع اللي التطبيق متوقّع بيها فعلاً على الجهاز.
 * الواجهة بتقارنها بالبصمة المتوقعة، فلو حد أعاد توقيع الملف بمفتاح تاني بيتقاله.
 * البلجن بيقرا حاجة واحدة بس: شهادة التطبيق نفسه. مفيش أي بيانات بتطلع برّه الجهاز.
 */
@CapacitorPlugin(name = "AppSignature")
public class AppSignaturePlugin extends Plugin {

    @PluginMethod
    public void verify(PluginCall call) {
        try {
            PackageManager manager = getContext().getPackageManager();
            String packageName = getContext().getPackageName();
            Signature[] signatures;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = manager.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES);
                SigningInfo signingInfo = info.signingInfo;
                signatures = signingInfo == null ? null : signingInfo.getApkContentsSigners();
            } else {
                PackageInfo info = manager.getPackageInfo(packageName, PackageManager.GET_SIGNATURES);
                signatures = info.signatures;
            }
            if (signatures == null || signatures.length == 0) {
                call.reject("no signature");
                return;
            }
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(signatures[0].toByteArray());
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) hex.append(String.format("%02x", b));

            JSObject result = new JSObject();
            result.put("sha256", hex.toString());
            result.put("packageName", packageName);
            result.put("debug", (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("signature check failed", error);
        }
    }
}
