package com.kisanconnect.service;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.NotificationRepository;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
    private final NotificationRepository notes;
    public NotificationService(NotificationRepository notes) { this.notes = notes; }

    public void push(User to, String message, String link) {
        Notification n = new Notification();
        n.user = to; n.message = message; n.link = link;
        notes.save(n);
    }
}
