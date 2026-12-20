package com.kisanconnect.repo;

import com.kisanconnect.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByPhone(String phone);
    List<User> findByRole(String role);
    List<User> findByRoleAndDistrictIgnoreCase(String role, String district);
    @Query("select distinct u.state from User u where u.state is not null and u.state <> ''")
    List<String> distinctStates();
}
