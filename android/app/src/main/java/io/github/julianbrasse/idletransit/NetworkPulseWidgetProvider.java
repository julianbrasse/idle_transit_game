package io.github.julianbrasse.idletransit;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class NetworkPulseWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, NetworkPulseWidgetProvider.class));
        for (int id : ids) {
            updateWidget(context, mgr, id);
        }
    }

    private static String formatVaultStatus(long savedAtMs, int capHours) {
        long elapsedMin = Math.max(0L, (System.currentTimeMillis() - savedAtMs) / 60000L);
        if (elapsedMin < 2L) {
            return capHours <= 0 ? "Live · ∞ Vault" : "Live · " + capHours + "h Cap";
        }
        long hrs = elapsedMin / 60L;
        long mins = elapsedMin % 60L;
        String elapsedStr = hrs > 0 ? hrs + "h " + mins + "m" : mins + "m";
        if (capHours <= 0) {
            return "Vault " + elapsedStr + " / ∞";
        }
        long capMin = capHours * 60L;
        if (elapsedMin >= capMin) {
            return "Vault Full (" + capHours + "h)";
        }
        return "Vault " + elapsedStr + " / " + capHours + "h";
    }

    private static void updateWidget(Context context, AppWidgetManager mgr, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String cityName = prefs.getString("cityName", "Idle Transit");
        String cashText = prefs.getString("cashText", "$0");
        String cashPerSecText = prefs.getString("cashPerSecText", "$0/s");
        int happinessPct = prefs.getInt("happinessPct", 100);
        int contractsDone = prefs.getInt("contractsDone", 0);
        int contractsTotal = prefs.getInt("contractsTotal", 4);
        int offlineCapHours = prefs.getInt("offlineCapHours", 2);
        long savedAtMs = prefs.getLong("savedAtMs", System.currentTimeMillis());

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_network_pulse);
        views.setTextViewText(R.id.widget_city_title, cityName);
        views.setTextViewText(R.id.widget_happiness, happinessPct + "% Happy");
        views.setTextViewText(R.id.widget_cash, cashText);
        views.setTextViewText(R.id.widget_rate, cashPerSecText);
        views.setTextViewText(R.id.widget_vault, formatVaultStatus(savedAtMs, offlineCapHours));
        views.setTextViewText(R.id.widget_contracts, "Contracts " + contractsDone + "/" + contractsTotal);

        Intent launch = new Intent(context, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            context,
            101,
            launch,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_pulse_root, pi);
        mgr.updateAppWidget(widgetId, views);
    }
}
