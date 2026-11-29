package org.ms.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Schema(description = "Translation request payload")
public record TranslationRequest(
        @Schema(description = "Text to translate (max 5000 characters)", example = "Hello, how are you?", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank(message = "text must not be blank")
        @Size(max = 5000, message = "text exceeds maximum length")
        String text,

        @Schema(description = "Source language (e.g. 'auto', 'en', 'fr', 'es')", example = "auto", defaultValue = "auto")
        String sourceLanguage,

        @Schema(description = "Target script: 'arabic' or 'latin'", example = "arabic", defaultValue = "arabic")
        @Pattern(regexp = "(?i)^(arabic|latin)$", message = "script must be either 'arabic' or 'latin'")
        String script
) {
    public TranslationRequest {
        if (sourceLanguage == null || sourceLanguage.isBlank()) {
            sourceLanguage = "auto";
        } else {
            sourceLanguage = sourceLanguage.trim();
        }
        if (script == null || script.isBlank()) {
            script = "arabic";
        } else {
            script = script.trim().toLowerCase();
        }
    }
}
