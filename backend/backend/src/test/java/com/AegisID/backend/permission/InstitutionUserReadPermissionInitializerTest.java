package com.AegisID.backend.permission;

import com.AegisID.backend.permission.entity.Permission;
import com.AegisID.backend.permission.repsitory.PermissionRepository;
import com.AegisID.backend.role.entity.Role;
import com.AegisID.backend.role.repsitory.RolePermissionRepository;
import com.AegisID.backend.role.repsitory.RoleRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;

import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InstitutionUserReadPermissionInitializerTest {

    @Mock
    private PermissionRepository permissionRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private RolePermissionRepository rolePermissionRepository;

    @Test
    void assignsInstitutionReadPermissionOnlyToIssuerReviewerRoles() throws Exception {
        Permission permission = mock(Permission.class);
        when(permission.getId()).thenReturn(51L);
        when(permissionRepository.findByPermissionCode("USER_READ_INSTITUTION"))
                .thenReturn(Optional.empty());
        when(permissionRepository.save(any(Permission.class))).thenReturn(permission);

        Role reviewer = mock(Role.class);
        when(reviewer.getId()).thenReturn(61L);
        when(roleRepository.findAllByName("ISSUER_REVIEWER"))
                .thenReturn(List.of(reviewer));
        when(rolePermissionRepository.existsByRoleIdAndPermissionId(61L, 51L))
                .thenReturn(false);

        InstitutionUserReadPermissionInitializer initializer =
                new InstitutionUserReadPermissionInitializer(
                        permissionRepository,
                        roleRepository,
                        rolePermissionRepository
                );

        initializer.run(new DefaultApplicationArguments(new String[0]));

        verify(rolePermissionRepository).save(argThat(link ->
                link.getRoleId().equals(61L) && link.getPermissionId().equals(51L)
        ));
        verify(permissionRepository).save(argThat(created ->
                created.getPermissionCode().equals("USER_READ_INSTITUTION")
                        && created.getModule().equals("USER")
        ));
        verify(roleRepository).findAllByName("ISSUER_REVIEWER");
        verifyNoInteractionsWithVerifierRole();
    }

    private void verifyNoInteractionsWithVerifierRole() {
        verify(roleRepository, never()).findAllByName("VERIFIER");
    }
}
