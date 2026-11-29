package org.ms.backend.exception;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    @DisplayName("Should map LlmException to 502 Bad Gateway")
    void testLlmExceptionMapping() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/translate");
        LlmException ex = new LlmException("Upstream failed");

        ResponseEntity<ErrorResponse> response = handler.handleLlmException(ex, request);

        assertEquals(HttpStatus.BAD_GATEWAY, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(502, response.getBody().status());
        assertEquals("Upstream failed", response.getBody().message());
        assertEquals("/api/translate", response.getBody().path());
    }

    @Test
    @DisplayName("Should map RateLimitExceededException to 429 Too Many Requests")
    void testRateLimitMapping() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/translate");
        RateLimitExceededException ex = new RateLimitExceededException("Rate limit exceeded");

        ResponseEntity<ErrorResponse> response = handler.handleRateLimit(ex, request);

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, response.getStatusCode());
        assertEquals(429, response.getBody().status());
    }

    @Test
    @DisplayName("Should map TextTooLongException to 413 Payload Too Large")
    void testTextTooLongMapping() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/translate");
        TextTooLongException ex = new TextTooLongException("Text exceeds 5000 characters");

        ResponseEntity<ErrorResponse> response = handler.handleTextTooLong(ex, request);

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, response.getStatusCode());
        assertEquals(413, response.getBody().status());
    }

    @Test
    @DisplayName("Should map UserAlreadyExistsException to 409 Conflict")
    void testUserAlreadyExistsMapping() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/register");
        UserAlreadyExistsException ex = new UserAlreadyExistsException("Username alice already exists");

        ResponseEntity<ErrorResponse> response = handler.handleUserAlreadyExists(ex, request);

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals(409, response.getBody().status());
    }
}
