package com.csamlory.kesh;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/** Receives the message the build sends the moment a new release is published. */
public class PushService extends FirebaseMessagingService {
    static void subscribe() {
        FirebaseMessaging.getInstance().subscribeToTopic("updates");
    }

    @Override
    public void onNewToken(String token) {
        subscribe();
    }

    @Override
    public void onMessageReceived(RemoteMessage message) {
        try {
            UpdateJob.announce(this, Integer.parseInt(message.getData().get("code")),
                    String.valueOf(message.getData().get("name")), String.valueOf(message.getData().get("notes")));
        } catch (Exception ignored) {
            // A malformed message is dropped; the periodic check still finds the release.
        }
    }
}
