
package com.AegisID.backend.authentication.dto;

import java.util.List;
import java.util.Map;

public class LoginResponse {

    private String token;
    private String username;
    private Map<String, Object> user;
    private List<String> roles;
    private List<String> permissions;

    public LoginResponse() {
    }

    public LoginResponse(String token, String username, Map<String, Object> user, List<String> roles, List<String> permissions) {
        this.token = token;
        this.username = username;
        this.user = user;
        this.roles = roles;
        this.permissions = permissions;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public Map<String, Object> getUser() { return user; }
    public void setUser(Map<String, Object> user) { this.user = user; }
    public List<String> getRoles() { return roles; }
    public void setRoles(List<String> roles) { this.roles = roles; }
    public List<String> getPermissions() { return permissions; }
    public void setPermissions(List<String> permissions) { this.permissions = permissions; }
}
