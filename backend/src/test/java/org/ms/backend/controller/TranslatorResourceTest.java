package org.ms.backend.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.ms.backend.config.AppProperties;
import org.ms.backend.dto.TranslationRequest;
import org.ms.backend.dto.TranslationResponse;
import org.ms.backend.exception.TextTooLongException;
import org.ms.backend.security.RateLimiterService;
import org.ms.backend.service.TranslationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TranslatorResourceTest {

    @Mock
    private TranslationService translationService;

    @Mock
    private RateLimiterService rateLimiterService;

    private AppProperties appProperties;
    private TranslatorResource translatorResource;
    private Authentication authentication;

    @BeforeEach
    void setUp() {
        appProperties = new AppProperties(
                null, null, null,
                new AppProperties.LimitsProperties(100),
                new AppProperties.RateLimitProperties(30)
        );
        translatorResource = new TranslatorResource(translationService, rateLimiterService, appProperties);
        authentication = new UsernamePasswordAuthenticationToken("alice", "password");
    }

    @Test
    @DisplayName("TranslatorResource delegates translate call to TranslationService")
    void testTranslateDelegation() {
        TranslationRequest request = new TranslationRequest("Hello", "en", "arabic");
        TranslationResponse expected = new TranslationResponse(
                "Hello", "English", "Moroccan Arabic (Darija)", "arabic", "Salam", "gemini-2.5-flash", 120
        );

        when(translationService.translate(request)).thenReturn(expected);

        ResponseEntity<TranslationResponse> response = translatorResource.translate(request, authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Salam", response.getBody().translation());
        verify(rateLimiterService).checkRateLimit("user:alice");
        verify(translationService).translate(request);
    }

    @Test
    @DisplayName("Throws TextTooLongException when text length exceeds configured limit")
    void testTextTooLong() {
        String longText = "a".repeat(101);
        TranslationRequest request = new TranslationRequest(longText, "en", "arabic");

        assertThrows(TextTooLongException.class, () -> translatorResource.translate(request, authentication));
        verify(rateLimiterService).checkRateLimit("user:alice");
        verify(translationService, never()).translate(any());
    }
}
