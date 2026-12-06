package in.gullak.app;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/** Receives bills shared to Gullak from other apps (Blinkit, Gmail, WhatsApp, Files). */
@CapacitorPlugin(name = "ShareIn")
public class ShareInPlugin extends Plugin {
    private JSObject pending = null;
    private static final int MAX = 15 * 1024 * 1024;

    @Override
    public void load() {
        handle(getActivity().getIntent(), false);
    }

    public void handle(Intent intent, boolean notify) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri == null) return;
        try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
            if (in == null) return;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n, total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > MAX) return;
                out.write(buf, 0, n);
            }
            String mime = intent.getType();
            String real = getContext().getContentResolver().getType(uri);
            if (real != null) mime = real;
            JSObject o = new JSObject();
            o.put("mime", mime == null ? "image/jpeg" : mime);
            o.put("name", uri.getLastPathSegment());
            o.put("data", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
            pending = o;
            intent.setAction(Intent.ACTION_MAIN);
            if (notify && hasListeners("shared")) {
                notifyListeners("shared", o, true);
                pending = null;
            }
        } catch (Exception e) {
            // ignore unreadable shares
        }
    }

    @PluginMethod
    public void getShared(PluginCall call) {
        JSObject r = pending == null ? new JSObject() : pending;
        pending = null;
        call.resolve(r);
    }
}
