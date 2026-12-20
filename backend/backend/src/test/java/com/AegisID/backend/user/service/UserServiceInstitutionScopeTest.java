package com.AegisID.backend.user.service;

import com.AegisID.backend.role.entity.Role;
import com.AegisID.backend.role.entity.UserRole;
import com.AegisID.backend.role.repsitory.RoleRepository;
import com.AegisID.backend.role.repsitory.UserRoleRepository;
import com.AegisID.backend.user.dto.InstitutionUserResponse;
import com.AegisID.backend.user.entity.User;
import com.AegisID.backend.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceInstitutionScopeTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private UserRoleRepository userRoleRepository;

    @InjectMocks
    private UserService userService;

    @Test
    void issuerReadsOnlyUsersFromTheInstitutionOnTheirActiveRole() {
        User issuer = new User();
        issuer.setId(11L);
        when(userRepository.findByUsername("issuer"))
                .thenReturn(Optional.of(issuer));
        when(userRoleRepository.findByUserIdAndStatus(anyLong(), eq(UserRole.Status.ACTIVE)))
                .thenReturn(List.of());

        UserRole activeAssignment = new UserRole();
        activeAssignment.setRoleId(21L);
        when(userRoleRepository.findByUserIdAndStatus(11L, UserRole.Status.ACTIVE))
                .thenReturn(List.of(activeAssignment));

        Role issuerRole = mock(Role.class);
        when(issuerRole.getStatus()).thenReturn(Role.Status.ACTIVE);
        when(issuerRole.getName()).thenReturn("ISSUER_REVIEWER");
        when(issuerRole.getOrganizationId()).thenReturn(31L);
        when(roleRepository.findById(21L)).thenReturn(Optional.of(issuerRole));

        User institutionUser = new User();
        institutionUser.setId(41L);
        institutionUser.setUsername("institution-user");
        institutionUser.setEmail("user@example.test");
        institutionUser.setFullName("Institution User");
        when(userRepository.findByOrganizationId(31L))
                .thenReturn(List.of(institutionUser));

        List<InstitutionUserResponse> users =
                userService.getUsersForIssuerInstitution("issuer");

        assertEquals(1, users.size());
        assertEquals(41L, users.get(0).id());
        assertEquals("Institution User", users.get(0).fullName());
        verify(userRepository).findByOrganizationId(31L);
        verify(userRepository, never()).findByOrganizationId(32L);
    }

    @Test
    void deniesUsersWithoutOneActiveIssuerInstitution() {
        User issuer = new User();
        issuer.setId(11L);
        when(userRepository.findByUsername("issuer"))
                .thenReturn(Optional.of(issuer));
        when(userRoleRepository.findByUserIdAndStatus(11L, UserRole.Status.ACTIVE))
                .thenReturn(List.of());

        assertThrows(
                AccessDeniedException.class,
                () -> userService.getUsersForIssuerInstitution("issuer")
        );
        verify(userRepository, never()).findByOrganizationId(anyLong());
    }

    @Test
    void deniesActiveNonIssuerRoleEvenIfItHasAnInstitution() {
        User issuer = new User();
        issuer.setId(11L);
        when(userRepository.findByUsername("issuer"))
                .thenReturn(Optional.of(issuer));

        UserRole activeAssignment = new UserRole();
        activeAssignment.setRoleId(21L);
        when(userRoleRepository.findByUserIdAndStatus(11L, UserRole.Status.ACTIVE))
                .thenReturn(List.of(activeAssignment));

        Role verifierRole = mock(Role.class);
        when(verifierRole.getStatus()).thenReturn(Role.Status.ACTIVE);
        when(verifierRole.getName()).thenReturn("VERIFIER");
        when(roleRepository.findById(21L)).thenReturn(Optional.of(verifierRole));

        assertThrows(
                AccessDeniedException.class,
                () -> userService.getUsersForIssuerInstitution("issuer")
        );
        verify(userRepository, never()).findByOrganizationId(anyLong());
    }

    @Test
    void deniesIssuerWithAmbiguousActiveInstitutionAssignments() {
        User issuer = new User();
        issuer.setId(11L);
        when(userRepository.findByUsername("issuer"))
                .thenReturn(Optional.of(issuer));

        UserRole firstAssignment = new UserRole();
        firstAssignment.setRoleId(21L);
        UserRole secondAssignment = new UserRole();
        secondAssignment.setRoleId(22L);
        when(userRoleRepository.findByUserIdAndStatus(11L, UserRole.Status.ACTIVE))
                .thenReturn(List.of(firstAssignment, secondAssignment));

        Role firstRole = activeIssuerRole(31L);
        Role secondRole = activeIssuerRole(32L);
        when(roleRepository.findById(21L)).thenReturn(Optional.of(firstRole));
        when(roleRepository.findById(22L)).thenReturn(Optional.of(secondRole));

        assertThrows(
                AccessDeniedException.class,
                () -> userService.getUsersForIssuerInstitution("issuer")
        );
        verify(userRepository, never()).findByOrganizationId(anyLong());
    }

    private Role activeIssuerRole(Long organizationId) {
        Role role = mock(Role.class);
        when(role.getStatus()).thenReturn(Role.Status.ACTIVE);
        when(role.getName()).thenReturn("ISSUER_REVIEWER");
        when(role.getOrganizationId()).thenReturn(organizationId);
        return role;
    }
}
