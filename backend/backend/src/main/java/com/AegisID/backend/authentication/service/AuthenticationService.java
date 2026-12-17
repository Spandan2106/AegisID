package com.AegisID.backend.authentication.service;

import com.AegisID.backend.authentication.dto.LoginRequest;
import com.AegisID.backend.authentication.dto.LoginResponse;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import com.AegisID.backend.role.entity.Role;
import com.AegisID.backend.role.entity.UserRole;
import com.AegisID.backend.role.repsitory.RoleRepository;
import com.AegisID.backend.role.repsitory.UserRoleRepository;
import com.AegisID.backend.user.entity.User;
import com.AegisID.backend.user.repository.UserRepository;
import java.util.List;
import java.util.Map;

@Service
public class AuthenticationService {

    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;

    public AuthenticationService(
            AuthenticationManager authenticationManager,
            CustomUserDetailsService userDetailsService,
            JwtService jwtService,
            UserRepository userRepository,
            UserRoleRepository userRoleRepository,
            RoleRepository roleRepository) {

        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
    }

    public LoginResponse login(LoginRequest loginRequest) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                loginRequest.getUsername(),
                                loginRequest.getPassword()
                        )
                );

        UserDetails userDetails =
                (UserDetails) authentication.getPrincipal();

        String token =
                jwtService.generateToken(userDetails);

        return createResponse(token, userDetails);
    }

    public LoginResponse currentUser(String username) {
        UserDetails userDetails = userDetailsService.loadUserByUsername(username);
        return createResponse(null, userDetails);
    }

    private LoginResponse createResponse(String token, UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new IllegalStateException("Authenticated user no longer exists"));
        List<String> roles = userRoleRepository.findByUserIdAndStatus(user.getId(), UserRole.Status.ACTIVE)
                .stream().map(UserRole::getRoleId).map(roleId -> roleRepository.findById(roleId).orElse(null))
                .filter(role -> role != null && role.getStatus() == Role.Status.ACTIVE)
                .map(Role::getName).distinct().toList();
        String primaryRole = roles.isEmpty() ? "" : roles.get(0);
        Map<String, Object> profile = Map.of(
                "id", user.getId(), "username", user.getUsername(), "email", user.getEmail(),
                "fullName", user.getFullName(), "role", primaryRole,
                "organizationId", user.getOrganizationId(), "departmentId", user.getDepartmentId() == null ? 0L : user.getDepartmentId(),
                "status", user.getStatus());
        List<String> permissions = userDetails.getAuthorities().stream()
                .map(authority -> authority.getAuthority()).distinct().toList();
        return new LoginResponse(token, user.getUsername(), profile, roles, permissions);
    }
}

