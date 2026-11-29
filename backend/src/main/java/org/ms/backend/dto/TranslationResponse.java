package org.ms.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Translation response payload")
public record TranslationResponse(
        @Schema(description = "Original input text", example = "Hello, how are you?")
        String originalText,

        @Schema(description = "Detected source language", example = "English")
        String detectedSourceLanguage,

        @Schema(description = "Target language", example = "Moroccan Arabic (Darija)")
        String targetLanguage,

        @Schema(description = "Output script used", example = "arabic")
        String script,

        @Schema(description = "Translated text in Moroccan Darija", example = "السلام، كيداير؟")
        String translation,

        @Schema(description = "LLM model utilized for the translation", example = "gemini-2.5-flash")
        String model,

        @Schema(description = "Processing latency in milliseconds", example = "842")
        long latencyMs
) {}
