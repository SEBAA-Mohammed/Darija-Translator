package org.ms.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.ms.backend.dto.TranslationRequest;
import org.ms.backend.dto.TranslationResponse;
import org.ms.backend.exception.LlmException;
import org.ms.backend.llm.LlmClient;
import org.ms.backend.llm.PromptFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class TranslationService {

    private static final Logger log = LoggerFactory.getLogger(TranslationService.class);
    private static final String TARGET_LANGUAGE = "Moroccan Arabic (Darija)";

    private final LlmClient llmClient;
    private final PromptFactory promptFactory;
    private final ObjectMapper objectMapper;

    public TranslationService(LlmClient llmClient, PromptFactory promptFactory, ObjectMapper objectMapper) {
        this.llmClient = llmClient;
        this.promptFactory = promptFactory;
        this.objectMapper = objectMapper;
    }

    public TranslationResponse translate(TranslationRequest request) {
        long startTime = System.currentTimeMillis();

        String systemPrompt = promptFactory.buildSystemPrompt(request.script());
        String userPrompt = promptFactory.buildUserPrompt(request.text(), request.sourceLanguage());

        String rawResponse = llmClient.generate(systemPrompt, userPrompt);
        long latencyMs = System.currentTimeMillis() - startTime;

        ParsedTranslation parsed = parseLlmResponse(rawResponse);

        return new TranslationResponse(
                request.text(),
                parsed.detectedSourceLanguage(),
                TARGET_LANGUAGE,
                request.script(),
                parsed.translation(),
                llmClient.getModelName(),
                latencyMs
        );
    }

    private ParsedTranslation parseLlmResponse(String rawResponse) {
        if (rawResponse == null || rawResponse.isBlank()) {
            throw new LlmException("LLM returned an empty response");
        }

        String cleaned = cleanJsonOutput(rawResponse);

        try {
            JsonNode root = objectMapper.readTree(cleaned);
            if (!root.isObject()) {
                throw new LlmException("LLM response did not contain a valid JSON object");
            }

            JsonNode translationNode = root.get("translation");
            if (translationNode == null || translationNode.isNull() || translationNode.asText().isBlank()) {
                throw new LlmException("LLM response missing 'translation' field");
            }

            JsonNode detectedLangNode = root.get("detectedSourceLanguage");
            String detectedSourceLanguage = (detectedLangNode != null && !detectedLangNode.isNull() && !detectedLangNode.asText().isBlank())
                    ? detectedLangNode.asText().trim()
                    : "Auto-detected";

            return new ParsedTranslation(detectedSourceLanguage, translationNode.asText().trim());
        } catch (LlmException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to parse LLM JSON response. Malformed payload encountered: {}", ex.getMessage());
            throw new LlmException("Failed to parse LLM translation response", ex);
        }
    }

    private String cleanJsonOutput(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```json")) {
            trimmed = trimmed.substring(7);
        } else if (trimmed.startsWith("```")) {
            trimmed = trimmed.substring(3);
        }
        if (trimmed.endsWith("```")) {
            trimmed = trimmed.substring(0, trimmed.length() - 3);
        }
        return trimmed.trim();
    }

    public record ParsedTranslation(String detectedSourceLanguage, String translation) {}
}
