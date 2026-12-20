package com.AegisID.backend.user.service;

import com.AegisID.backend.role.entity.Role;
import com.AegisID.backend.role.entity.UserRole;
import com.AegisID.backend.role.repsitory.RoleRepository;
import com.AegisID.backend.role.repsitory.UserRoleRepository;
import com.AegisID.backend.user.dto.InstitutionUserResponse;
import com.AegisID.backend.user.entity.User;
import com.AegisID.backend.user.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            RoleRepository roleRepository,
            UserRoleRepository userRoleRepository) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.roleRepository = roleRepository;
        this.userRoleRepository = userRoleRepository;
    }

    // =========================
    // GET ALL USERS
    // =========================

    public List<User> getAllUsers() {
        List<User> users = userRepository.findAll();
        users.forEach(this::populatePrimaryRole);
        return users;
    }

    public List<InstitutionUserResponse> getUsersForIssuerInstitution(String username) {
        User issuer = userRepository.findByUsername(username)
                .orElseThrow(() -> new AccessDeniedException("No active issuer assignment"));

        List<Long> institutionIds = userRoleRepository
                .findByUserIdAndStatus(issuer.getId(), UserRole.Status.ACTIVE)
                .stream()
                .map(UserRole::getRoleId)
                .map(roleRepository::findById)
                .flatMap(Optional::stream)
                .filter(role -> role.getStatus() == Role.Status.ACTIVE)
                .filter(role -> "ISSUER_REVIEWER".equals(role.getName()))
                .map(Role::getOrganizationId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (institutionIds.size() != 1) {
            throw new AccessDeniedException("A single active issuer institution is required");
        }

        return userRepository.findByOrganizationId(institutionIds.get(0))
                .stream()
                .map(this::toInstitutionUserResponse)
                .toList();
    }

    // =========================
    // GET USER BY ID
    // =========================

    public User getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "User not found with id: " + id
                        )
                );
        populatePrimaryRole(user);
        return user;
    }

    // =========================
    // CREATE USER
    // =========================

    public User createUser(User user) {

        // Check username
        if (userRepository.existsByUsername(user.getUsername())) {

            throw new RuntimeException(
                    "Username already exists"
            );
        }

        // Check email
        if (userRepository.existsByEmail(user.getEmail())) {

            throw new RuntimeException(
                    "Email already exists"
            );
        }

        /*
         * Hash password before saving.
         *
         * The value currently received through passwordHash
         * is treated as the raw password temporarily.
         *
         * Later, Phase 5 will introduce a proper
         * RegisterRequest DTO with a "password" field.
         */
        if (user.getPasswordHash() != null &&
                !user.getPasswordHash().isBlank()) {

            user.setPasswordHash(
                    passwordEncoder.encode(
                            user.getPasswordHash()
                    )
            );
        }

        User saved = userRepository.save(user);
        assignRole(saved);
        populatePrimaryRole(saved);
        return saved;
    }

    // =========================
    // UPDATE USER
    // =========================

    public User updateUser(
            Long id,
            User updatedUser) {

        User existingUser = getUserById(id);

        existingUser.setUsername(
                updatedUser.getUsername()
        );

        existingUser.setEmail(
                updatedUser.getEmail()
        );

        existingUser.setStatus(
                updatedUser.getStatus()
        );

        /*
         * Only change the password if a new password
         * was actually supplied.
         */
        if (updatedUser.getPasswordHash() != null &&
                !updatedUser.getPasswordHash().isBlank()) {

            existingUser.setPasswordHash(
                    passwordEncoder.encode(
                            updatedUser.getPasswordHash()
                    )
            );
        }

        User saved = userRepository.save(existingUser);
        if (updatedUser.getRole() != null && !updatedUser.getRole().isBlank()) {
            replacePrimaryRole(saved, updatedUser.getRole());
        }
        populatePrimaryRole(saved);
        return saved;
    }

    public User changeStatus(Long id, String action) {
        User user = getUserById(id);
        String normalized = action == null ? "" : action.toLowerCase();
        if ("suspend".equals(normalized)) {
            user.setStatus("SUSPENDED");
        } else if ("activate".equals(normalized) || "reactivate".equals(normalized)) {
            user.setStatus("ACTIVE");
        } else {
            throw new IllegalArgumentException("Unsupported user action: " + action);
        }
        User saved = userRepository.save(user);
        populatePrimaryRole(saved);
        return saved;
    }

    private void populatePrimaryRole(User user) {
        String roleName = userRoleRepository.findByUserIdAndStatus(user.getId(), UserRole.Status.ACTIVE)
                .stream()
                .map(UserRole::getRoleId)
                .map(roleRepository::findById)
                .filter(Optional::isPresent)
                .map(Optional::get)
                .filter(role -> role.getStatus() == Role.Status.ACTIVE)
                .map(Role::getName)
                .findFirst()
                .orElse(null);
        user.setRole(roleName);
    }

    private InstitutionUserResponse toInstitutionUserResponse(User user) {
        populatePrimaryRole(user);
        return new InstitutionUserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole()
        );
    }

    private void assignRole(User user) {
        if (user.getRole() == null || user.getRole().isBlank()) {
            user.setRole("USER");
        }
        replacePrimaryRole(user, user.getRole());
    }

    private void replacePrimaryRole(User user, String roleName) {
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new IllegalArgumentException("Role not found: " + roleName));
        userRoleRepository.findByUserIdAndStatus(user.getId(), UserRole.Status.ACTIVE)
                .forEach(assignment -> {
                    assignment.setStatus(UserRole.Status.REVOKED);
                    assignment.setRevokedAt(java.time.LocalDateTime.now());
                    userRoleRepository.save(assignment);
                });
        if (!userRoleRepository.existsByUserIdAndRoleIdAndStatus(
                user.getId(), role.getId(), UserRole.Status.ACTIVE)) {
            UserRole assignment = new UserRole();
            assignment.setUserId(user.getId());
            assignment.setRoleId(role.getId());
            userRoleRepository.save(assignment);
        }
    }

    // =========================
    // DELETE USER
    // =========================

    public void deleteUser(Long id) {

        if (!userRepository.existsById(id)) {

            throw new RuntimeException(
                    "User not found with id: " + id
            );
        }

        userRepository.deleteById(id);
    }
}