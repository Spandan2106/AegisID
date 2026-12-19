package com.AegisID.backend.application.repository;

import com.AegisID.backend.application.entity.Application;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    Optional<Application> findByUsername(String username);
    Optional<Application> findByEmail(String email);
}
