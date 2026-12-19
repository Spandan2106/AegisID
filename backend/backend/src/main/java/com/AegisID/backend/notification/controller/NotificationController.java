package com.AegisID.backend.notification.controller;

import com.AegisID.backend.notification.entity.Notification;
import com.AegisID.backend.notification.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationRepository repository;

    public NotificationController(NotificationRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<Notification>> getNotifications() {
        return ResponseEntity.ok(repository.findAllByOrderByTimestampDesc());
    }

    @PostMapping
    public ResponseEntity<Notification> createNotification(@RequestBody Notification notification) {
        if (notification.getTitle() == null || notification.getTitle().isBlank()) {
            throw new IllegalArgumentException("Notification title is required");
        }
        if (!List.of("success", "error", "info").contains(notification.getType())) {
            notification.setType("info");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(notification));
    }
}
