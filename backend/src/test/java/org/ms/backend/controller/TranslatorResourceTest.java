package org.ms.backend.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.ms.backend.dto.TranslationRequest;
import org.ms.backend.dto.TranslationResponse;
import org.ms.backend.service.TranslationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TranslatorResourceTest {

    @Mock
    private TranslationService translationService;

    @InjectMocks
    private TranslatorResource translatorResource;

    @Test
    @DisplayName("TranslatorResource delegates translate call to TranslationService")
    void testTranslateDelegation() {
        TranslationRequest request = new TranslationRequest("Hello", "en", "arabic");
        TranslationResponse expected = new TranslationResponse(
                "Hello", "English", "Moroccan Arabic (Darija)", "arabic", "Salam", "gemini-2.5-flash", 120
        );

        when(translationService.translate(request)).thenReturn(expected);

        ResponseEntity<TranslationResponse> response = translatorResource.translate(request);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Salam", response.getBody().translation());
        verify(translationService).translate(request);
    }
}
