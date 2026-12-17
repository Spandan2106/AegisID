package com.AegisID.backend.authentication.config;

import com.AegisID.backend.organization.entity.Organization;
import com.AegisID.backend.organization.repository.OrganizationRepository;
import com.AegisID.backend.permission.entity.Permission;
import com.AegisID.backend.permission.repsitory.PermissionRepository;
import com.AegisID.backend.role.entity.Role;
import com.AegisID.backend.role.entity.RolePermission;
import com.AegisID.backend.role.entity.UserRole;
import com.AegisID.backend.role.repsitory.RolePermissionRepository;
import com.AegisID.backend.role.repsitory.RoleRepository;
import com.AegisID.backend.role.repsitory.UserRoleRepository;
import com.AegisID.backend.user.entity.User;
import com.AegisID.backend.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Map;

@Component
@Profile("local")
public class LocalTestAccountBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(LocalTestAccountBootstrap.class);
    private final OrganizationRepository organizations;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final RolePermissionRepository rolePermissions;
    private final UserRoleRepository userRoles;
    private final PasswordEncoder encoder;
    @Value("${local.bootstrap.enabled:false}") private boolean enabled;
    @Value("${LOCAL_TEST_PASSWORD:}") private String password;
    @Value("${LOCAL_TEST_RESET_PASSWORDS:false}") private boolean resetPasswords;

    public LocalTestAccountBootstrap(OrganizationRepository organizations, UserRepository users,
            RoleRepository roles, PermissionRepository permissions, RolePermissionRepository rolePermissions,
            UserRoleRepository userRoles, PasswordEncoder encoder) {
        this.organizations = organizations; this.users = users; this.roles = roles;
        this.permissions = permissions; this.rolePermissions = rolePermissions;
        this.userRoles = userRoles; this.encoder = encoder;
    }

    @Override @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled) { log.info("Local test account bootstrap is disabled."); return; }
        if (password == null || password.length() < 16) throw new IllegalStateException("LOCAL_TEST_PASSWORD must be set to a local-only password of at least 16 characters.");
        log.info("Local test account bootstrap is enabled; ensuring five local test users exist. Local password reset: {}.", resetPasswords);
        Organization org = organizations.findByOrganizationCode("AEGIS-LOCAL")
                .orElseGet(() -> { Organization x = new Organization(); x.setOrganizationCode("AEGIS-LOCAL"); x.setName("AegisID Local Test Organization"); return organizations.save(x); });

        Map<String, List<String>> roleGrants = Map.of(
            "PLATFORM_ADMIN", List.of("USER_READ","USER_CREATE","USER_UPDATE","USER_SUSPEND","IDENTITY_READ","IDENTITY_CREATE","IDENTITY_UPDATE","IDENTITY_VERIFY","IDENTITY_SUSPEND","IDENTITY_REVOKE","CREDENTIAL_READ","CREDENTIAL_CREATE","CREDENTIAL_VERIFY","CREDENTIAL_REVOKE","CREDENTIAL_UPDATE","ASSET_READ","ASSET_CREATE","ASSET_UPDATE","ASSET_VERIFY","ASSET_ASSIGN","ASSET_TRANSFER","ASSET_REVOKE","ASSET_MINT"),
            "INSTITUTION_ADMIN", List.of("USER_READ","USER_CREATE","USER_UPDATE","IDENTITY_READ","IDENTITY_CREATE","IDENTITY_UPDATE","IDENTITY_VERIFY","CREDENTIAL_READ","CREDENTIAL_CREATE","CREDENTIAL_VERIFY","ASSET_READ","ASSET_CREATE","ASSET_UPDATE","ASSET_VERIFY"),
            "ISSUER_REVIEWER", List.of("IDENTITY_READ","IDENTITY_VERIFY","CREDENTIAL_READ","CREDENTIAL_CREATE","CREDENTIAL_VERIFY","ASSET_READ","ASSET_VERIFY","ASSET_UPDATE"),
            "DOCUMENT_OWNER", List.of("IDENTITY_READ","IDENTITY_CREATE","CREDENTIAL_READ","ASSET_READ","ASSET_CREATE","ASSET_VERIFY"),
            "VERIFIER_AGENT", List.of("IDENTITY_READ","CREDENTIAL_READ","CREDENTIAL_VERIFY","ASSET_READ","ASSET_VERIFY"));
        roleGrants.forEach((name, grantCodes) -> {
            Role role = roles.findByName(name).orElseGet(() -> { Role r = new Role(); r.setName(name); r.setDescription("Local test role"); r.setOrganizationId(org.getId()); r.setSystemRole(true); return roles.save(r); });
            for (String code : grantCodes) {
                Permission permission = permissions.findByPermissionCode(code).orElseGet(() -> {
                    Permission p = new Permission(); p.setPermissionCode(code); p.setName(code.replace('_',' ')); p.setModule(code.substring(0, code.indexOf('_'))); return permissions.save(p);
                });
                if (!rolePermissions.existsByRoleIdAndPermissionId(role.getId(), permission.getId())) {
                    RolePermission link = new RolePermission(); link.setRoleId(role.getId()); link.setPermissionId(permission.getId()); rolePermissions.save(link);
                }
            }
            provision("local_" + name.toLowerCase(), name.toLowerCase().replace('_','.') + "@aegisid.local", name.replace('_',' '), org.getId(), role);
        });
        log.info("Local test account bootstrap completed. Passwords were not changed or logged.");
    }

    private void provision(String username, String email, String fullName, Long organizationId, Role role) {
        User user = users.findByUsername(username).orElseGet(() -> {
            User u = new User(); u.setUsername(username); u.setEmail(email); u.setFullName(fullName);
            u.setEmployeeCode("LOCAL-" + username.toUpperCase()); u.setOrganizationId(organizationId);
            u.setStatus("ACTIVE"); u.setPasswordHash(encoder.encode(password)); return users.save(u);
        });
        if (resetPasswords && (user.getPasswordHash() == null || !encoder.matches(password, user.getPasswordHash()))) {
            user.setPasswordHash(encoder.encode(password));
            users.save(user);
        }
        if (!userRoles.existsByUserIdAndRoleIdAndStatus(user.getId(), role.getId(), UserRole.Status.ACTIVE)) {
            UserRole assignment = new UserRole(); assignment.setUserId(user.getId()); assignment.setRoleId(role.getId());
            assignment.setStatus(UserRole.Status.ACTIVE); userRoles.save(assignment);
        }
    }
}
