package com.csamlory.kesh;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** Home-screen balance with shortcuts. The page sends the text, already hidden if a PIN is set. */
public class BalanceWidget extends AppWidgetProvider {
    static void update(Context context, String balance, String title, String add, String spend) {
        context.getSharedPreferences("widget", Context.MODE_PRIVATE).edit()
                .putString("balance", balance).putString("title", title)
                .putString("add", add).putString("spend", spend).apply();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        manager.updateAppWidget(new ComponentName(context, BalanceWidget.class), views(context));
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, views(context));
    }

    private static RemoteViews views(Context context) {
        SharedPreferences saved = context.getSharedPreferences("widget", Context.MODE_PRIVATE);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget);
        views.setTextViewText(R.id.widget_balance, saved.getString("balance", "Kesh"));
        views.setTextViewText(R.id.widget_title, saved.getString("title", "TOTAL BALANCE"));
        views.setTextViewText(R.id.widget_add, saved.getString("add", "Add money"));
        views.setTextViewText(R.id.widget_spend, saved.getString("spend", "Spend"));
        views.setOnClickPendingIntent(R.id.widget_root, open(context, 10, ""));
        views.setOnClickPendingIntent(R.id.widget_add, open(context, 11, "add"));
        views.setOnClickPendingIntent(R.id.widget_spend, open(context, 12, "spend"));
        return views;
    }

    private static PendingIntent open(Context context, int code, String screen) {
        Intent intent = new Intent(context, MainActivity.class)
                .putExtra("screen", screen)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, code, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
