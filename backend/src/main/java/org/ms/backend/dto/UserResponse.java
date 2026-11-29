package org.ms.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "User identity and roles information")
public record UserResponse(
        @Schema(description = "Username", example = "alice")
        String username,

        @Schema(description = "Assigned roles", example = "[\"USER\"]")
        List<String> roles
) {}
