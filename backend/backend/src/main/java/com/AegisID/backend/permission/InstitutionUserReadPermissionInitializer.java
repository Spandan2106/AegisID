package com.AegisID.backend.permission;

import com.AegisID.backend.permission.entity.Permission;
import com.AegisID.backend.permission.repsitory.PermissionRepository;
import com.AegisID.backend.role.entity.Role;
import com.AegisID.backend.role.entity.RolePermission;
import com.AegisID.backend.role.repsitory.RolePermissionRepository;
import com.AegisID.backend.role.repsitory.RoleRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class InstitutionUserReadPermissionInitializer implements ApplicationRunner {

    private static final String PERMISSION_CODE = "USER_READ_INSTITUTION";
    private static final String ISSUER_REVIEWER_ROLE = "ISSUER_REVIEWER";

    private final PermissionRepository permissionRepository;
    private final RoleRepository roleRepository;
    private final RolePermissionRepository rolePermissionRepository;

    public InstitutionUserReadPermissionInitializer(
            PermissionRepository permissionRepository,
            RoleRepository roleRepository,
            RolePermissionRepository rolePermissionRepository) {
        this.permissionRepository = permissionRepository;
        this.roleRepository = roleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Permission permission = permissionRepository.findByPermissionCode(PERMISSION_CODE)
                .orElseGet(this::createPermission);

        roleRepository.findAllByName(ISSUER_REVIEWER_ROLE)
                .forEach(role -> assignPermissionIfMissing(role, permission));
    }

    private Permission createPermission() {
        Permission permission = new Permission();
        permission.setPermissionCode(PERMISSION_CODE);
        permission.setName("Read institution users");
        permission.setModule("USER");
        permission.setDescription("Read users belonging to the issuer's assigned institution");
        return permissionRepository.save(permission);
    }

    private void assignPermissionIfMissing(Role role, Permission permission) {
        if (!rolePermissionRepository.existsByRoleIdAndPermissionId(role.getId(), permission.getId())) {
            RolePermission rolePermission = new RolePermission();
            rolePermission.setRoleId(role.getId());
            rolePermission.setPermissionId(permission.getId());
            rolePermissionRepository.save(rolePermission);
        }
    }
}
