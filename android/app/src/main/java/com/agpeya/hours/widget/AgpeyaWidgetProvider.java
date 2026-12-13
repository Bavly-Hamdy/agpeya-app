package com.agpeya.hours.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import com.agpeya.hours.MainActivity;
import com.agpeya.hours.R;

import java.util.Calendar;

/**
 * ودجت الشاشة الرئيسية: الساعة الحالية والوقت الباقي عليها.
 *
 * الأرقام كلها عربية-هندية (٠١٢٣٤٥٦٧٨٩) مهما كانت لغة الجهاز، والعدّاد
 * بيتحدّث كل دقيقة بتنبية واحدة بسيطة، وبيتوقف لوحده لما الودجت يتشال.
 */
public class AgpeyaWidgetProvider extends AppWidgetProvider {

    static final String ACTION_TICK = "com.agpeya.hours.WIDGET_TICK";
    private static final int TICK_REQUEST = 2;

    /** ساعة واحدة في اليوم: الاسم وبدايتها بالدقايق من منتصف الليل. */
    static final class Slot {
        final String id;
        final String name;
        final int start;

        Slot(String id, String name, int start) {
            this.id = id;
            this.name = name;
            this.start = start;
        }
    }

    static final Slot[] SLOTS = {
        new Slot("midnight1", "نصف الليل — الخدمة الأولى", 0),
        new Slot("prime", "صلاة باكر", 6 * 60),
        new Slot("terce", "صلاة الساعة الثالثة", 9 * 60),
        new Slot("sext", "صلاة الساعة السادسة", 12 * 60),
        new Slot("none", "صلاة الساعة التاسعة", 15 * 60),
        new Slot("vespers", "صلاة الغروب", 18 * 60),
        new Slot("compline", "صلاة النوم", 21 * 60),
    };

    /** بيحوّل الأرقام لعربية-هندية، لأن الودجت بيترسم بلغة المشغّل مش بلغة التطبيق. */
    static String arabicDigits(String value) {
        char[] out = new char[value.length()];
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            out[i] = (c >= '0' && c <= '9') ? (char) ('\u0660' + (c - '0')) : c;
        }
        return new String(out);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        renderAll(context, manager);
        scheduleNextMinute(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_TICK.equals(intent.getAction())) {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            renderAll(context, manager);
            scheduleNextMinute(context);
        }
    }

    @Override
    public void onDeleted(Context context, int[] appWidgetIds) {
        super.onDeleted(context, appWidgetIds);
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] remaining = manager.getAppWidgetIds(new ComponentName(context, AgpeyaWidgetProvider.class));
        if (remaining.length == 0) {
            cancelTicks(context);
        }
    }

    private void renderAll(Context context, AppWidgetManager manager) {
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, AgpeyaWidgetProvider.class));
        for (int id : ids) {
            render(context, manager, id);
        }
    }

    /** بيحسب الساعة الحالية واللي بعدها من الساعة الحقيقية للجهاز. */
    private void render(Context context, AppWidgetManager manager, int widgetId) {
        Calendar now = Calendar.getInstance();
        int minutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);

        int index = SLOTS.length - 1;
        for (int i = 0; i < SLOTS.length; i++) {
            if (SLOTS[i].start <= minutes) index = i;
        }
        Slot current = SLOTS[index];
        Slot next = SLOTS[(index + 1) % SLOTS.length];

        int nextStart = next.start;
        if (nextStart <= minutes) nextStart += 24 * 60;
        int remaining = nextStart - minutes;

        String left;
        if (remaining >= 60) {
            left = context.getString(
                    R.string.widget_remaining_hours,
                    arabicDigits(String.valueOf(remaining / 60)),
                    arabicDigits(String.format(java.util.Locale.US, "%02d", remaining % 60)));
        } else {
            left = context.getString(R.string.widget_remaining_minutes, arabicDigits(String.valueOf(remaining)));
        }

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_agpeya);
        views.setTextViewText(R.id.widget_hour, current.name);
        views.setTextViewText(R.id.widget_remaining, left);
        views.setTextViewText(
                R.id.widget_next,
                context.getString(R.string.widget_next_format, next.name));

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pending = PendingIntent.getActivity(
                context,
                0,
                open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, pending);

        manager.updateAppWidget(widgetId, views);
    }

    /** تنبيه عند أول الدقيقة الجاية: العدّاد بيتحدّث كل دقيقة والاسم بيتغيّر في وقته. */
    private void scheduleNextMinute(Context context) {
        Calendar target = Calendar.getInstance();
        target.add(Calendar.MINUTE, 1);
        target.set(Calendar.SECOND, 2);
        target.set(Calendar.MILLISECOND, 0);

        Intent tick = new Intent(context, AgpeyaWidgetProvider.class);
        tick.setAction(ACTION_TICK);
        PendingIntent pending = PendingIntent.getBroadcast(
                context,
                TICK_REQUEST,
                tick,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        try {
            alarms.setExact(AlarmManager.RTC, target.getTimeInMillis(), pending);
        } catch (SecurityException denied) {
            // من غير إذن التوقيت المضبوط بنستخدم تنبيه عادي.
            alarms.set(AlarmManager.RTC, target.getTimeInMillis(), pending);
        }
    }

    private void cancelTicks(Context context) {
        Intent tick = new Intent(context, AgpeyaWidgetProvider.class);
        tick.setAction(ACTION_TICK);
        PendingIntent pending = PendingIntent.getBroadcast(
                context,
                TICK_REQUEST,
                tick,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) alarms.cancel(pending);
    }
}
