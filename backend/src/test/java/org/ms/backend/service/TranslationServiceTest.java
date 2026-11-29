package org.ms.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.ms.backend.dto.TranslationRequest;
import org.ms.backend.dto.TranslationResponse;
import org.ms.backend.exception.LlmException;
import org.ms.backend.llm.LlmClient;
import org.ms.backend.llm.PromptFactory;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TranslationServiceTest {

    @Mock
    private LlmClient llmClient;

    private TranslationService translationService;

    @BeforeEach
    void setUp() {
        PromptFactory promptFactory = new PromptFactory();
        ObjectMapper objectMapper = new ObjectMapper();
        translationService = new TranslationService(llmClient, promptFactory, objectMapper);
    }

    @Test
    @DisplayName("Successfully translates and parses valid JSON response")
    void testSuccessfulTranslation() {
        String json = """
                {
                  "detectedSourceLanguage": "English",
                  "translation": "السلام، كيداير؟"
                }
                """;

        when(llmClient.generate(anyString(), anyString())).thenReturn(json);
        when(llmClient.getModelName()).thenReturn("gemini-2.5-flash");

        TranslationRequest request = new TranslationRequest("Hello, how are you?", "en", "arabic");
        TranslationResponse response = translationService.translate(request);

        assertNotNull(response);
        assertEquals("Hello, how are you?", response.originalText());
        assertEquals("English", response.detectedSourceLanguage());
        assertEquals("Moroccan Arabic (Darija)", response.targetLanguage());
        assertEquals("arabic", response.script());
        assertEquals("السلام، كيداير؟", response.translation());
        assertEquals("gemini-2.5-flash", response.model());
        assertTrue(response.latencyMs() >= 0);
    }

    @Test
    @DisplayName("Handles markdown backticks around JSON response")
    void testMarkdownCodeFences() {
        String jsonWithFences = """
                ```json
                {
                  "detectedSourceLanguage": "French",
                  "translation": "salam, kidayr?"
                }
                ```
                """;

        when(llmClient.generate(anyString(), anyString())).thenReturn(jsonWithFences);
        when(llmClient.getModelName()).thenReturn("gemini-2.5-flash");

        TranslationRequest request = new TranslationRequest("Salut, comment vas-tu?", "fr", "latin");
        TranslationResponse response = translationService.translate(request);

        assertEquals("salam, kidayr?", response.translation());
        assertEquals("French", response.detectedSourceLanguage());
        assertEquals("latin", response.script());
    }

    @Test
    @DisplayName("Throws LlmException when response is malformed JSON")
    void testMalformedJson() {
        when(llmClient.generate(anyString(), anyString())).thenReturn("This is not JSON");

        TranslationRequest request = new TranslationRequest("Hello", "en", "arabic");
        assertThrows(LlmException.class, () -> translationService.translate(request));
    }

    @Test
    @DisplayName("Throws LlmException when translation field is missing")
    void testMissingTranslationField() {
        when(llmClient.generate(anyString(), anyString())).thenReturn("{\"detectedSourceLanguage\": \"English\"}");

        TranslationRequest request = new TranslationRequest("Hello", "en", "arabic");
        assertThrows(LlmException.class, () -> translationService.translate(request));
    }

    @Test
    @DisplayName("Throws LlmException when LLM returns blank response")
    void testBlankResponse() {
        when(llmClient.generate(anyString(), anyString())).thenReturn("   ");

        TranslationRequest request = new TranslationRequest("Hello", "en", "arabic");
        assertThrows(LlmException.class, () -> translationService.translate(request));
    }
}
