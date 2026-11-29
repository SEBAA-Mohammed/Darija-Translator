package org.ms.backend.security;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.ms.backend.config.AppProperties;
import org.ms.backend.exception.RateLimitExceededException;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class RateLimiterServiceTest {

    @Test
    @DisplayName("Allows requests under threshold and throws RateLimitExceededException when exceeded")
    void testRateLimiterThreshold() {
        AppProperties properties = new AppProperties(
                null, null, null, null,
                new AppProperties.RateLimitProperties(3)
        );

        RateLimiterService service = new RateLimiterService(properties);

        assertDoesNotThrow(() -> service.checkRateLimit("user:alice"));
        assertDoesNotThrow(() -> service.checkRateLimit("user:alice"));
        assertDoesNotThrow(() -> service.checkRateLimit("user:alice"));

        assertThrows(RateLimitExceededException.class, () -> service.checkRateLimit("user:alice"));

        // Different user should still be allowed
        assertDoesNotThrow(() -> service.checkRateLimit("user:bob"));
    }
}
