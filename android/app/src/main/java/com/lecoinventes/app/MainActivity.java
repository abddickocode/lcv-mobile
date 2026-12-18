package com.lecoinventes.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        createDefaultNotificationChannel();
    }

    /** Canal par defaut utilise par les notifications push FCM (obligatoire des Android 8). */
    private void createDefaultNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(
            "lcv_default",
            "Notifications Le Coin Ventes",
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Messages, offres, commandes et alertes Le Coin Ventes");
        manager.createNotificationChannel(channel);
    }
}
