package org.ms.backend.user;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public record User(
        Long id,
        String username,
        String passwordHash,
        String roles,
        boolean enabled,
        String createdAt
) {
    public static User create(String username, String passwordHash, String roles) {
        return new User(null, username, passwordHash, roles, true, Instant.now().toString());
    }

    public List<String> getRoleList() {
        if (roles == null || roles.isBlank()) {
            return List.of("USER");
        }
        return Arrays.stream(roles.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
