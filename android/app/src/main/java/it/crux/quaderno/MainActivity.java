package it.crux.quaderno;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle state) {
        registerPlugin(DiaryExport.class);
        super.onCreate(state);
    }
}
