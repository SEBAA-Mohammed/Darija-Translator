package org.ms.backend.exception;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Should return 401 with Basic challenge for anonymous access denial")
    void testAnonymousAccessDeniedIsUnauthorized() {
        SecurityContextHolder.getContext().setAuthentication(new AnonymousAuthenticationToken(
                "test-key", "anonymousUser", List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS"))
        ));
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/translate");

        ResponseEntity<ErrorResponse> response = handler.handleAccessDenied(
                new AccessDeniedException("Denied"), request
        );

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        assertEquals("Basic realm=\"Darija Translator\"", response.getHeaders().getFirst(HttpHeaders.WWW_AUTHENTICATE));
        assertEquals(401, response.getBody().status());
        assertEquals("/api/translate", response.getBody().path());
    }

    @Test
    @DisplayName("Should keep 403 for authenticated users without the required role")
    void testAuthenticatedAccessDeniedRemainsForbidden() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                "alice", "password", List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        ));
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/translate");

        ResponseEntity<ErrorResponse> response = handler.handleAccessDenied(
                new AccessDeniedException("Denied"), request
        );

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals(403, response.getBody().status());
    }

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
