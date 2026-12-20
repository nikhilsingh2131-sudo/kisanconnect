package com.kisanconnect.web;

import com.kisanconnect.model.User;
import com.kisanconnect.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class CurrentUser {
    private final UserRepository users;
    public CurrentUser(UserRepository users) { this.users = users; }

    public User get() {
        String email = String.valueOf(SecurityContextHolder.getContext().getAuthentication().getPrincipal());
        return users.findByEmail(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    public User require(String role) {
        User u = get();
        if (!role.equals(u.role)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only " + role.toLowerCase() + "s can do this");
        return u;
    }
}
