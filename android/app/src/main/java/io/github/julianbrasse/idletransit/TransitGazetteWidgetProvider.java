package io.github.julianbrasse.idletransit;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class TransitGazetteWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, TransitGazetteWidgetProvider.class));
        for (int id : ids) {
            updateWidget(context, mgr, id);
        }
    }

    private static void updateWidget(Context context, AppWidgetManager mgr, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String cityName = prefs.getString("cityName", "Idle Transit");
        int contractsDone = prefs.getInt("contractsDone", 0);
        int contractsTotal = prefs.getInt("contractsTotal", 4);
        String headline = prefs.getString("gazetteHeadline", "Tap to open your transit network & latest dispatches.");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_gazette);
        views.setTextViewText(R.id.widget_gazette_meta, cityName + " · " + contractsDone + "/" + contractsTotal + " Contracts");
        views.setTextViewText(R.id.widget_gazette_headline, headline);

        Intent launch = new Intent(context, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            context,
            102,
            launch,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_gazette_root, pi);
        mgr.updateAppWidget(widgetId, views);
    }
}
