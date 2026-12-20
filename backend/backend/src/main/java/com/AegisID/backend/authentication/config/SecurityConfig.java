package com.AegisID.backend.authentication.config;

import com.AegisID.backend.authentication.security.JwtAuthenticationFilter;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    // =========================================================
    // PASSWORD ENCODER
    // =========================================================

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }


    // =========================================================
    // AUTHENTICATION MANAGER
    // =========================================================

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration)
            throws Exception {

        return configuration.getAuthenticationManager();
    }


    // =========================================================
    // SECURITY FILTER CHAIN
    // =========================================================

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter)
            throws Exception {

        http

                // =====================================================
                // CSRF
                // =====================================================

                .csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, exception) -> {
                            response.setStatus(401);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\":\"Authentication required or credentials are invalid\"}");
                        })
                        .accessDeniedHandler((request, response, exception) -> {
                            response.setStatus(403);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\":\"You do not have permission to perform this action\"}");
                        }))


                // =====================================================
                // AUTHORIZATION
                // =====================================================

                .authorizeHttpRequests(auth -> auth

                        // =================================================
                        // PUBLIC ENDPOINTS
                        // =================================================

                        .requestMatchers(
                                "/api/health"
                        )
                        .permitAll()


                        // =================================================
                        // AUTHENTICATION
                        // =================================================

                        .requestMatchers(
                                "/api/auth/login",
                                "/api/auth/dev-login"
                        )
                        .permitAll()

                        // Public access application and institution lookup
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/applications"
                        )
                        .permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/organizations",
                                "/api/organizations/**"
                        )
                        .permitAll()


                        // =================================================
                        // WEBAUTHN
                        // =================================================

                        .requestMatchers(
                                "/webauthn/**",
                                "/login/webauthn"
                        )
                        .permitAll()


                        // =================================================
                        // CSRF ENDPOINT
                        // =================================================

                        .requestMatchers(
                                "/csrf"
                        )
                        .permitAll()


                        // =================================================
                        // BLOCKCHAIN DIGITAL ASSETS
                        // =================================================

                        // Read asset from blockchain
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/blockchain/asset/**"
                        )
                        .hasAuthority("ASSET_READ")


                        // Anchor / mint asset on blockchain
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/blockchain/asset/anchor"
                        )
                        .hasAuthority("ASSET_MINT")


                        // Update asset status on blockchain
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/blockchain/asset/*/status"
                        )
                        .hasAuthority("ASSET_REVOKE")


                        // Update asset owner on blockchain
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/blockchain/asset/*/owner"
                        )
                        .hasAuthority("ASSET_TRANSFER")


                        // =================================================
                        // USER APIs
                        // =================================================

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/users/institution"
                        )
                        .hasAuthority("USER_READ_INSTITUTION")


                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/users/**"
                        )
                        .hasAuthority("USER_READ")


                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/users"
                        )
                        .hasAuthority("USER_CREATE")


                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/users/**"
                        )
                        .hasAuthority("USER_UPDATE")


                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/users/**"
                        )
                        .hasAuthority("USER_SUSPEND")


                        // =================================================
                        // IDENTITY APIs
                        // =================================================

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/identities/**"
                        )
                        .hasAuthority("IDENTITY_READ")


                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/identities"
                        )
                        .hasAuthority("IDENTITY_CREATE")


                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/identities/*/wallet"
                        )
                        .hasAuthority("IDENTITY_UPDATE")


                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/identities/*/verify"
                        )
                        .hasAuthority("IDENTITY_VERIFY")


                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/identities/*/reject"
                        )
                        .hasAuthority("IDENTITY_VERIFY")


                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/identities/*/suspend"
                        )
                        .hasAuthority("IDENTITY_SUSPEND")


                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/identities/*/revoke"
                        )
                        .hasAuthority("IDENTITY_REVOKE")


                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/identities/*/reactivate"
                        )
                        .hasAuthority("IDENTITY_UPDATE")


                        // =================================================
                        // CREDENTIAL APIs
                        // =================================================

                        // Verify / validate credential
                        // Must come BEFORE general credential GET rule.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/credentials/*/verify",
                                "/api/credentials/*/validate"
                        )
                        .hasAuthority("CREDENTIAL_VERIFY")


                        // Read credentials
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/credentials/**"
                        )
                        .hasAuthority("CREDENTIAL_READ")


                        // Create credential
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/credentials"
                        )
                        .hasAuthority("CREDENTIAL_CREATE")


                        // Revoke credential
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/credentials/*/revoke"
                        )
                        .hasAuthority("CREDENTIAL_REVOKE")


                        // Reactivate credential
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/credentials/*/reactivate"
                        )
                        .hasAuthority("CREDENTIAL_UPDATE")


                        // Expire credential
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/credentials/*/expire"
                        )
                        .hasAuthority("CREDENTIAL_UPDATE")


                        // =================================================
                        // DIGITAL ASSET APIs
                        // =================================================

                        // Verify asset integrity
                        // Must come BEFORE general GET /api/assets/**
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assets/*/verify"
                        )
                        .hasAuthority("ASSET_VERIFY")


                        // Read assets
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assets",
                                "/api/assets/**"
                        )
                        .hasAuthority("ASSET_READ")


                        // Create asset
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/assets"
                        )
                        .hasAuthority("ASSET_CREATE")


                        // Update asset details
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/assets/*"
                        )
                        .hasAuthority("ASSET_UPDATE")


                        // Assign asset
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/assets/*/assign"
                        )
                        .hasAuthority("ASSET_ASSIGN")


                        // Transfer asset
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/assets/*/transfer"
                        )
                        .hasAuthority("ASSET_TRANSFER")


                        // Revoke asset
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/assets/*/revoke"
                        )
                        .hasAuthority("ASSET_REVOKE")


                        // Restore asset
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/assets/*/restore"
                        )
                        .hasAuthority("ASSET_UPDATE")


                        // =================================================
                        // EVERYTHING ELSE
                        // =================================================

                        .anyRequest()
                        .authenticated()
                )


                // =====================================================
                // JWT FILTER
                // =====================================================

                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                )


                // =====================================================
                // WEBAUTHN CONFIGURATION
                // =====================================================

                .webAuthn(webAuthn -> webAuthn
                        .rpName("AegisID")
                        .rpId("localhost")
                        .allowedOrigins(
                                "http://localhost:8080"
                        )
                );


        return http.build();
    }
}
