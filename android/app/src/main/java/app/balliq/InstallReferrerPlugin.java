package app.balliq;

import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.android.installreferrer.api.ReferrerDetails;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Which link brought this install (1.9.3, 9 Dec 2026). Google Play hands the
 * app the referrer= string of the store link it was installed from, so a
 * creator's balliq.app/<slug> link (api/get.js adds utm_source=<slug>) can be
 * counted by the app itself rather than by Play Console's late, rounded
 * reports. The JS side is src/lib/installReferrer.js; it decides what to send.
 *
 * Always RESOLVES, never rejects: { code } is OK, SERVICE_UNAVAILABLE,
 * SERVICE_DISCONNECTED, FEATURE_NOT_SUPPORTED, DEVELOPER_ERROR,
 * PERMISSION_ERROR or ERROR, and with OK also referrer, clickTs and
 * installBeginTs (seconds). Everything is caught: this runs on launch, and a
 * measurement must never take the app down.
 */
@CapacitorPlugin(name = "InstallReferrer")
public class InstallReferrerPlugin extends Plugin {

    @PluginMethod
    public void read(PluginCall call) {
        final AtomicBoolean done = new AtomicBoolean(false);
        final InstallReferrerClient client;
        try {
            client = InstallReferrerClient.newBuilder(getContext()).build();
        } catch (Throwable t) {
            answer(call, done, "ERROR", null);
            return;
        }
        try {
            client.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int responseCode) {
                    try {
                        if (responseCode == InstallReferrerClient.InstallReferrerResponse.OK) {
                            ReferrerDetails d = client.getInstallReferrer();
                            JSObject ret = new JSObject();
                            ret.put("referrer", d.getInstallReferrer() == null ? "" : d.getInstallReferrer());
                            ret.put("clickTs", d.getReferrerClickTimestampSeconds());
                            ret.put("installBeginTs", d.getInstallBeginTimestampSeconds());
                            answer(call, done, "OK", ret);
                        } else {
                            answer(call, done, codeName(responseCode), null);
                        }
                    } catch (Throwable t) {
                        answer(call, done, "ERROR", null);
                    } finally {
                        try { client.endConnection(); } catch (Throwable ignored) { }
                    }
                }

                @Override
                public void onInstallReferrerServiceDisconnected() {
                    answer(call, done, "SERVICE_DISCONNECTED", null);
                }
            });
        } catch (Throwable t) {
            answer(call, done, "ERROR", null);
        }
    }

    private static void answer(PluginCall call, AtomicBoolean done, String code, JSObject body) {
        if (!done.compareAndSet(false, true)) return;
        JSObject ret = body != null ? body : new JSObject();
        ret.put("code", code);
        call.resolve(ret);
    }

    private static String codeName(int code) {
        switch (code) {
            case InstallReferrerClient.InstallReferrerResponse.SERVICE_UNAVAILABLE: return "SERVICE_UNAVAILABLE";
            case InstallReferrerClient.InstallReferrerResponse.FEATURE_NOT_SUPPORTED: return "FEATURE_NOT_SUPPORTED";
            case InstallReferrerClient.InstallReferrerResponse.DEVELOPER_ERROR: return "DEVELOPER_ERROR";
            // PERMISSION_ERROR (4) is written as a number: not every 2.x
            // release names the constant.
            case 4: return "PERMISSION_ERROR";
            case InstallReferrerClient.InstallReferrerResponse.SERVICE_DISCONNECTED: return "SERVICE_DISCONNECTED";
            default: return "ERROR";
        }
    }
}
