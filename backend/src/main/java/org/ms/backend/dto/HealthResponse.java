package org.ms.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Health status response")
public record HealthResponse(
        @Schema(description = "Service health status", example = "UP")
        String status
) {
    public static final HealthResponse UP = new HealthResponse("UP");
}
