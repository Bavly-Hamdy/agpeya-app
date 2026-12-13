package com.agpeya.hours;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;

/**
 * القراءة الصوتية بصوت الجهاز نفسه: مفيش ملفات صوتية ولا إنترنت.
 * الويب بينادي speak/stop، ولما القراءة تخلص بنبلّغ الواجهة بـ speechDone.
 */
@CapacitorPlugin(name = "AgpeyaNative")
public class AgpeyaNativePlugin extends Plugin implements TextToSpeech.OnInitListener {

    private TextToSpeech engine;
    private boolean ready;
    private String pending;

    @Override
    public void load() {
        engine = new TextToSpeech(getContext(), this);
        engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
            }

            @Override
            public void onDone(String utteranceId) {
                notifyListeners("speechDone", new JSObject());
            }

            @Override
            public void onError(String utteranceId) {
                notifyListeners("speechDone", new JSObject());
            }
        });
    }

    @Override
    public void onInit(int status) {
        if (status != TextToSpeech.SUCCESS || engine == null) {
            return;
        }
        ready = true;
        int arabic = engine.setLanguage(new Locale("ar", "EG"));
        if (arabic == TextToSpeech.LANG_MISSING_DATA || arabic == TextToSpeech.LANG_NOT_SUPPORTED) {
            engine.setLanguage(Locale.getDefault());
        }
        if (pending != null) {
            start(pending);
            pending = null;
        }
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            JSObject result = new JSObject();
            result.put("started", false);
            call.resolve(result);
            return;
        }
        float rate = call.getFloat("rate", 0.95f);
        if (engine != null) {
            engine.setSpeechRate(rate);
        }
        boolean started = true;
        if (ready && engine != null) {
            start(text);
        } else {
            // المحرّك لسه بيجهّز؛ بنحفظ النص وبنشغّله أول ما يبقى جاهز.
            pending = text;
        }
        JSObject result = new JSObject();
        result.put("started", started);
        call.resolve(result);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        pending = null;
        if (engine != null) {
            engine.stop();
        }
        call.resolve();
    }

    private void start(String text) {
        Bundle params = new Bundle();
        engine.speak(text, TextToSpeech.QUEUE_FLUSH, params, "agpeya-hour");
    }

    @Override
    protected void handleOnDestroy() {
        if (engine != null) {
            engine.stop();
            engine.shutdown();
            engine = null;
        }
        super.handleOnDestroy();
    }
}
