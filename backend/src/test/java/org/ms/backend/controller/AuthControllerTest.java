package org.ms.backend.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.ms.backend.dto.RegisterRequest;
import org.ms.backend.dto.UserResponse;
import org.ms.backend.security.RateLimiterService;
import org.ms.backend.user.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private UserService userService;

    @Mock
    private RateLimiterService rateLimiterService;

    @InjectMocks
    private AuthController authController;

    @Test
    @DisplayName("Register endpoint returns 201 Created and user response")
    void testRegister() {
        RegisterRequest request = new RegisterRequest("alice", "S3cretPass!");
        UserResponse response = new UserResponse("alice", List.of("USER"));
        when(userService.register(request)).thenReturn(response);

        MockHttpServletRequest httpRequest = new MockHttpServletRequest();
        httpRequest.setRemoteAddr("127.0.0.1");

        ResponseEntity<UserResponse> result = authController.register(request, httpRequest);

        assertEquals(HttpStatus.CREATED, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals("alice", result.getBody().username());
        verify(rateLimiterService).checkRateLimit(startsWith("ip:"));
        verify(userService).register(request);
    }

    @Test
    @DisplayName("/api/me returns authenticated user identity and roles")
    void testMe() {
        var auth = new UsernamePasswordAuthenticationToken(
                "student",
                "password",
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"), new SimpleGrantedAuthority("ROLE_USER"))
        );

        ResponseEntity<UserResponse> result = authController.me(auth);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals("student", result.getBody().username());
        assertEquals(List.of("ADMIN", "USER"), result.getBody().roles());
    }
}
