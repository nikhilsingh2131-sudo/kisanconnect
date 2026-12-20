package com.kisanconnect.repo;

import com.kisanconnect.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop50ByUserIdOrderByIdDesc(Long userId);
    List<Notification> findByUserIdAndReadFalse(Long userId);
}
