package com.AegisID.backend.application.service;

import com.AegisID.backend.application.entity.Application;
import com.AegisID.backend.application.repository.ApplicationRepository;
import com.AegisID.backend.role.entity.Role;
import com.AegisID.backend.role.entity.UserRole;
import com.AegisID.backend.role.repsitory.RoleRepository;
import com.AegisID.backend.role.repsitory.UserRoleRepository;
import com.AegisID.backend.organization.repository.OrganizationRepository;
import com.AegisID.backend.audit.entity.AuditLog;
import com.AegisID.backend.audit.repository.AuditLogRepository;
import com.AegisID.backend.user.entity.User;
import com.AegisID.backend.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.Map;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;
    private final OrganizationRepository organizationRepository;
    private final AuditLogRepository auditLogRepository;

    public ApplicationService(ApplicationRepository applicationRepository,
                              UserRepository userRepository,
                              RoleRepository roleRepository,
                              UserRoleRepository userRoleRepository,
                              PasswordEncoder passwordEncoder,
                              OrganizationRepository organizationRepository,
                              AuditLogRepository auditLogRepository) {
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.userRoleRepository = userRoleRepository;
        this.passwordEncoder = passwordEncoder;
        this.organizationRepository = organizationRepository;
        this.auditLogRepository = auditLogRepository;
    }

    public List<Application> getAllApplications() {
        return applicationRepository.findAll();
    }

    public Application submit(Application application) {
        if (application.getFullName() == null || application.getFullName().isBlank()) {
            throw new IllegalArgumentException("Full name is required");
        }
        if (application.getEmail() == null || application.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        if (application.getUsername() == null || application.getUsername().isBlank()) {
            throw new IllegalArgumentException("Username is required");
        }
        if (application.getOrganizationId() == null
                || !organizationRepository.existsById(application.getOrganizationId())) {
            throw new IllegalArgumentException("Institution not found");
        }
        application.setFullName(application.getFullName().trim());
        application.setEmail(application.getEmail().trim().toLowerCase());
        application.setUsername(application.getUsername().trim());
        if (applicationRepository.findByUsername(application.getUsername()).isPresent()
                || userRepository.existsByUsername(application.getUsername())) {
            throw new IllegalArgumentException("Username already exists");
        }
        if (applicationRepository.findByEmail(application.getEmail()).isPresent()
                || userRepository.existsByEmail(application.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }
        application.setStatus("PENDING");
        application = applicationRepository.save(application);
        AuditLog auditLog = new AuditLog();
        auditLog.setUsername("anonymous");
        auditLog.setAction("APPLICATION_SUBMIT");
        auditLog.setEntityType("APPLICATION");
        auditLog.setEntityId(application.getId());
        auditLog.setResult("SUCCESS");
        auditLogRepository.save(auditLog);
        return application;
    }

    @Transactional
    public Map<String, Object> approve(Long id) {
        Application application = applicationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));
        if ("APPROVED".equalsIgnoreCase(application.getStatus())) {
            throw new IllegalArgumentException("Application is already approved");
        }
        if (!"PENDING".equalsIgnoreCase(application.getStatus())) {
            throw new IllegalArgumentException("Only pending applications can be approved");
        }

        if (userRepository.existsByUsername(application.getUsername())
                || userRepository.existsByEmail(application.getEmail())) {
            throw new IllegalArgumentException("A user with this username or email already exists");
        }

        String generatedPassword = generatePassword();
        User user = new User();
        user.setOrganizationId(application.getOrganizationId());
        user.setEmployeeCode("USR-" + java.util.UUID.randomUUID());
        user.setUsername(application.getUsername());
        user.setEmail(application.getEmail());
        user.setFullName(application.getFullName());
        user.setStatus("ACTIVE");
        user.setPasswordHash(passwordEncoder.encode(generatedPassword));
        user = userRepository.save(user);

        Role userRole = roleRepository.findByName("USER")
                .orElseThrow(() -> new IllegalStateException("USER role is not configured"));
        if (!userRoleRepository.existsByUserIdAndRoleIdAndStatus(
                user.getId(), userRole.getId(), UserRole.Status.ACTIVE)) {
            UserRole assignment = new UserRole();
            assignment.setUserId(user.getId());
            assignment.setRoleId(userRole.getId());
            userRoleRepository.save(assignment);
        }

        application.setStatus("APPROVED");
        applicationRepository.save(application);
        AuditLog auditLog = new AuditLog();
        auditLog.setUsername("admin");
        auditLog.setAction("APPLICATION_APPROVE");
        auditLog.setEntityType("APPLICATION");
        auditLog.setEntityId(application.getId());
        auditLog.setResult("SUCCESS");
        auditLogRepository.save(auditLog);
        return Map.of("generatedPassword", generatedPassword);
    }

    public Application reject(Long id) {
        Application application = applicationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));
        if (!"PENDING".equalsIgnoreCase(application.getStatus())) {
            throw new IllegalArgumentException("Only pending applications can be rejected");
        }
        application.setStatus("REJECTED");
        application = applicationRepository.save(application);
        AuditLog auditLog = new AuditLog();
        auditLog.setUsername("admin");
        auditLog.setAction("APPLICATION_REJECT");
        auditLog.setEntityType("APPLICATION");
        auditLog.setEntityId(application.getId());
        auditLog.setResult("SUCCESS");
        auditLogRepository.save(auditLog);
        return application;
    }

    private String generatePassword() {
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
        SecureRandom random = new SecureRandom();
        StringBuilder password = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            password.append(alphabet.charAt(random.nextInt(alphabet.length())));
        }
        return password.toString();
    }
}
