package com.AegisID.backend.user.controller;

import com.AegisID.backend.authentication.config.SecurityConfig;
import com.AegisID.backend.authentication.service.CustomUserDetailsService;
import com.AegisID.backend.authentication.service.JwtService;
import com.AegisID.backend.user.dto.InstitutionUserResponse;
import com.AegisID.backend.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
@Import(SecurityConfig.class)
@EnableWebSecurity
class UserControllerAuthorizationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @MockitoBean
    private AuthenticationConfiguration authenticationConfiguration;

    @Test
    void issuerCanCallScopedEndpointButNotUnrestrictedEndpoint() throws Exception {
        when(userService.getUsersForIssuerInstitution("issuer"))
                .thenReturn(List.of(new InstitutionUserResponse(
                        1L, "user", "user@example.test", "User", "USER"
                )));

        mockMvc.perform(get("/api/users/institution")
                        .param("organizationId", "999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"organizationId\":999}")
                        .with(user("issuer").authorities(() -> "USER_READ_INSTITUTION")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].passwordHash").doesNotExist());

        mockMvc.perform(get("/api/users")
                        .with(user("issuer").authorities(() -> "USER_READ_INSTITUTION")))
                .andExpect(status().isForbidden());

        verify(userService).getUsersForIssuerInstitution("issuer");
        verify(userService, never()).getAllUsers();
    }

    @Test
    void platformAdminWithExistingUserReadPermissionKeepsUserManagementAccess() throws Exception {
        when(userService.getAllUsers()).thenReturn(List.of());

        mockMvc.perform(get("/api/users")
                        .with(user("platform-admin").authorities(() -> "USER_READ")))
                .andExpect(status().isOk());

        verify(userService).getAllUsers();
    }

    @Test
    void verifierWithoutInstitutionReadPermissionCannotUseScopedEndpoint() throws Exception {
        mockMvc.perform(get("/api/users/institution")
                        .with(user("verifier").authorities(() -> "IDENTITY_READ")))
                .andExpect(status().isForbidden());

        verifyNoInteractions(userService);
    }
}
