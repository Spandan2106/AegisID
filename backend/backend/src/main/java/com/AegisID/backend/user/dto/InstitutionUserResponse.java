package com.AegisID.backend.user.dto;

public record InstitutionUserResponse(
        Long id,
        String username,
        String email,
        String fullName,
        String role
) {
}
