package org.ms.backend.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class TranslationRequestTest {

    private static Validator validator;

    @BeforeAll
    static void setUp() {
        ValidatorFactory factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @Test
    @DisplayName("Should apply default values for sourceLanguage and script when null or blank")
    void testDefaults() {
        TranslationRequest request = new TranslationRequest("Salam", null, null);
        assertEquals("auto", request.sourceLanguage());
        assertEquals("arabic", request.script());

        TranslationRequest request2 = new TranslationRequest("Salam", "   ", "   ");
        assertEquals("auto", request2.sourceLanguage());
        assertEquals("arabic", request2.script());
    }

    @Test
    @DisplayName("Should normalize script to lower case")
    void testNormalizeScript() {
        TranslationRequest request = new TranslationRequest("Salam", "fr", "LATIN");
        assertEquals("latin", request.script());
    }

    @Test
    @DisplayName("Should fail validation when text is blank")
    void testValidationBlankText() {
        TranslationRequest request = new TranslationRequest("   ", "en", "arabic");
        var violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("text")));
    }

    @Test
    @DisplayName("Should fail validation when script is invalid")
    void testValidationInvalidScript() {
        TranslationRequest request = new TranslationRequest("Salam", "en", "cyrillic");
        var violations = validator.validate(request);
        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("script")));
    }

    @Test
    @DisplayName("Should pass validation for valid request")
    void testValidationSuccess() {
        TranslationRequest request = new TranslationRequest("Hello world", "en", "latin");
        var violations = validator.validate(request);
        assertTrue(violations.isEmpty());
    }
}
