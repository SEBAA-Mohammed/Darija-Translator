package org.ms.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @DefaultValue LlmProperties llm,
        @DefaultValue SecurityProperties security,
        @DefaultValue CorsProperties cors,
        @DefaultValue LimitsProperties limits,
        @DefaultValue RateLimitProperties rateLimit
) {
    public record LlmProperties(
            @DefaultValue("gemini") String provider,
            @DefaultValue GeminiProperties gemini,
            @DefaultValue OllamaProperties ollama
    ) {}

    public record GeminiProperties(
            @DefaultValue("gemini-2.5-flash") String model,
            String apiKey,
            @DefaultValue("5") int connectTimeoutSeconds,
            @DefaultValue("30") int readTimeoutSeconds
    ) {}

    public record OllamaProperties(
            @DefaultValue("http://localhost:11434") String baseUrl,
            @DefaultValue("qwen2.5:3b") String model,
            @DefaultValue("5") int connectTimeoutSeconds,
            @DefaultValue("60") int readTimeoutSeconds
    ) {}

    public record SecurityProperties(
            @DefaultValue("true") boolean registrationEnabled,
            SeedUserProperties seedUser
    ) {}

    public record SeedUserProperties(
            String username,
            String password
    ) {}

    public record CorsProperties(
            @DefaultValue({"http://localhost:5173", "chrome-extension://*"}) List<String> allowedOrigins
    ) {}

    public record LimitsProperties(
            @DefaultValue("5000") int maxTextLength
    ) {}

    public record RateLimitProperties(
            @DefaultValue("30") int perMinute
    ) {}
}
