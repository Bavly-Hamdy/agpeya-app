package com.agpeya.hours.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import android.widget.RemoteViews;

import com.agpeya.hours.MainActivity;
import com.agpeya.hours.R;

import java.util.Calendar;

/**
 * ودجت الشاشة الرئيسية: الساعة الحالية والوقت الباقي عليها.
 *
 * المواعيد جاية من نفس مواعيد الفهرس (٦ص، ٩ص، ١٢ظ، ٣ع، ٦م، ٩م، ومنتصف الليل)،
 * والعدّاد بيتحرك لوحده لأن الودجت بيستخدم Chronometer مش تحديث كل دقيقة.
 */
public class AgpeyaWidgetProvider extends AppWidgetProvider {

    static final String ACTION_TICK = "com.agpeya.hours.WIDGET_TICK";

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

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            render(context, manager, id);
        }
        scheduleNextBoundary(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_TICK.equals(intent.getAction())) {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, AgpeyaWidgetProvider.class));
            for (int id : ids) {
                render(context, manager, id);
            }
            scheduleNextBoundary(context);
        }
    }

    /** بيحسب الساعة الحالية واللي بعدها من الساعة الحقيقية للجهاز. */
    private void render(Context context, AppWidgetManager manager, int widgetId) {
        Calendar now = Calendar.getInstance();
        int minutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        int seconds = now.get(Calendar.SECOND);

        int index = SLOTS.length - 1;
        for (int i = 0; i < SLOTS.length; i++) {
            if (SLOTS[i].start <= minutes) index = i;
        }
        Slot current = SLOTS[index];
        Slot next = SLOTS[(index + 1) % SLOTS.length];

        int nextStart = next.start;
        if (nextStart <= minutes) nextStart += 24 * 60;
        long remainingMillis = ((long) nextStart - minutes) * 60_000L - seconds * 1000L;
        if (remainingMillis < 0) remainingMillis = 0;

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_agpeya);
        views.setTextViewText(R.id.widget_hour, current.name);
        views.setTextViewText(R.id.widget_next, context.getString(R.string.widget_next_format, next.name));
        views.setChronometerCountDown(R.id.widget_remaining, true);
        views.setChronometer(
                R.id.widget_remaining,
                SystemClock.elapsedRealtime() + remainingMillis,
                context.getString(R.string.widget_remaining_format),
                true);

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

    /** تنبيه عند بداية الساعة الجديدة عشان الاسم يتغيّر في وقته. */
    private void scheduleNextBoundary(Context context) {
        Calendar now = Calendar.getInstance();
        int minutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        int nextStart = 24 * 60;
        for (Slot slot : SLOTS) {
            if (slot.start > minutes) {
                nextStart = slot.start;
                break;
            }
        }
        Calendar target = Calendar.getInstance();
        target.set(Calendar.HOUR_OF_DAY, nextStart / 60);
        target.set(Calendar.MINUTE, nextStart % 60);
        target.set(Calendar.SECOND, 5);
        if (target.getTimeInMillis() <= System.currentTimeMillis()) {
            target.add(Calendar.DAY_OF_YEAR, 1);
        }

        Intent tick = new Intent(context, AgpeyaWidgetProvider.class);
        tick.setAction(ACTION_TICK);
        PendingIntent pending = PendingIntent.getBroadcast(
                context,
                1,
                tick,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        try {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, target.getTimeInMillis(), pending);
        } catch (SecurityException denied) {
            // من غير إذن التوقيت المضبوط بنستخدم تنبيه عادي، والودجت بيتحدّث كل نص ساعة كمان.
            alarms.set(AlarmManager.RTC_WAKEUP, target.getTimeInMillis(), pending);
        }
    }
}
