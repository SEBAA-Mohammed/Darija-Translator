package org.ms.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Schema(description = "User registration payload")
public record RegisterRequest(
        @Schema(description = "Unique username (3-32 characters, letters, digits, _, ., -)", example = "alice", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank(message = "username must not be blank")
        @Size(min = 3, max = 32, message = "username must be between 3 and 32 characters")
        @Pattern(regexp = "^[A-Za-z0-9_.-]+$", message = "username can only contain alphanumeric characters, underscores, dots, and hyphens")
        String username,

        @Schema(description = "User password (8-72 characters)", example = "S3cretPass!", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank(message = "password must not be blank")
        @Size(min = 8, max = 72, message = "password must be between 8 and 72 characters")
        String password
) {}
