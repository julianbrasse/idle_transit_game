package io.github.julianbrasse.idletransit;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    public static final String PREFS_NAME = "idle_transit_widgets";

    @PluginMethod
    public void syncSnapshot(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor ed = prefs.edit();
        ed.putString("companyName", call.getString("companyName", "Idle Transit"));
        ed.putString("cityName", call.getString("cityName", "Vespera Bay"));
        ed.putString("cashText", call.getString("cashText", "$0"));
        ed.putString("cashPerSecText", call.getString("cashPerSecText", "$0/s"));
        ed.putInt("happinessPct", call.getInt("happinessPct", 100));
        ed.putInt("blueprints", call.getInt("blueprints", 0));
        ed.putInt("activeLines", call.getInt("activeLines", 0));
        ed.putInt("activeVehicles", call.getInt("activeVehicles", 0));
        ed.putInt("contractsDone", call.getInt("contractsDone", 0));
        ed.putInt("contractsTotal", call.getInt("contractsTotal", 4));
        ed.putString("gazetteHeadline", call.getString("gazetteHeadline", "Open Idle Transit to start your network."));
        ed.putInt("offlineCapHours", call.getInt("offlineCapHours", 2));
        ed.putLong("savedAtMs", call.getLong("savedAtMs", System.currentTimeMillis()));
        ed.putString("theme", call.getString("theme", "dark"));
        ed.apply();

        NetworkPulseWidgetProvider.updateAllWidgets(ctx);
        TransitGazetteWidgetProvider.updateAllWidgets(ctx);
        call.resolve();
    }
}
