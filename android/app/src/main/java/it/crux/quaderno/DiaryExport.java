package it.crux.quaderno;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;

@CapacitorPlugin(name="DiaryExport")
public class DiaryExport extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        boolean excel = call.getBoolean("excel", false);
        Intent pick = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(excel ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/json")
            .putExtra(Intent.EXTRA_TITLE, excel ? "Il mio diario.xlsx" : "Il mio diario.json");
        startActivityForResult(call, pick, "writeDiary");
    }

    @ActivityCallback
    private void writeDiary(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK) {
            call.reject("Annullato", "CANCELLED");
            return;
        }
        Uri file = result.getData() == null ? null : result.getData().getData();
        String data = call.getString("data");
        if (file == null || data == null || !"content".equals(file.getScheme())) {
            call.reject("Destinazione non disponibile");
            return;
        }
        getBridge().execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(file, "wt")) {
                out.write(call.getBoolean("excel", false)
                    ? android.util.Base64.decode(data, android.util.Base64.DEFAULT)
                    : data.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            } catch (Exception e) {
                call.reject("Scrittura fallita", e);
                return;
            }
            call.resolve();
        });
    }
}
