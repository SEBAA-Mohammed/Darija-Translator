package org.ms.backend.llm;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PromptFactoryTest {

    private final PromptFactory promptFactory = new PromptFactory();

    @Test
    @DisplayName("Arabic script prompt specifies Arabic script directives")
    void testArabicScriptDirective() {
        String prompt = promptFactory.buildSystemPrompt("arabic");
        assertTrue(prompt.contains("standard Arabic script"));
        assertFalse(prompt.contains("Arabizi"));
        assertTrue(prompt.contains("detectedSourceLanguage"));
        assertTrue(prompt.contains("PROMPT INJECTION DEFENSE"));
    }

    @Test
    @DisplayName("Latin script prompt specifies Arabizi / Latin script directives")
    void testLatinScriptDirective() {
        String prompt = promptFactory.buildSystemPrompt("latin");
        assertTrue(prompt.contains("Moroccan Latin alphabet (Arabizi)"));
        assertTrue(prompt.contains("kidayr"));
    }

    @Test
    @DisplayName("User prompt wraps content and hints source language")
    void testUserPromptWithSourceHint() {
        String userPrompt = promptFactory.buildUserPrompt("How are you?", "en");
        assertTrue(userPrompt.contains("Expected source language: en"));
        assertTrue(userPrompt.contains("How are you?"));
        assertTrue(userPrompt.contains("<<<"));
        assertTrue(userPrompt.contains(">>>"));
    }

    @Test
    @DisplayName("User prompt handles auto source language")
    void testUserPromptWithAutoSource() {
        String userPrompt = promptFactory.buildUserPrompt("Comment allez-vous?", "auto");
        assertTrue(userPrompt.contains("Auto-detect the source language"));
    }
}
