package org.ms.backend.user;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.ms.backend.config.AppProperties;
import org.ms.backend.dto.RegisterRequest;
import org.ms.backend.dto.UserResponse;
import org.ms.backend.exception.RegistrationDisabledException;
import org.ms.backend.exception.UserAlreadyExistsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private AppProperties appProperties;
    private UserService userService;

    @BeforeEach
    void setUp() {
        appProperties = new AppProperties(
                null,
                new AppProperties.SecurityProperties(
                        true,
                        new AppProperties.SeedUserProperties("student", "changeme")
                ),
                null, null, null
        );
        userService = new UserService(userRepository, passwordEncoder, appProperties);
    }

    @Test
    @DisplayName("Seeds user when user does not exist")
    void testSeedUserWhenNotExists() {
        when(userRepository.existsByUsername("student")).thenReturn(false);
        when(passwordEncoder.encode("changeme")).thenReturn("encoded_pass");

        userService.seedInitialUser();

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertEquals("student", saved.username());
        assertEquals("encoded_pass", saved.passwordHash());
        assertEquals("ADMIN,USER", saved.roles());
    }

    @Test
    @DisplayName("Skips seeding when user already exists")
    void testSeedUserWhenAlreadyExists() {
        when(userRepository.existsByUsername("student")).thenReturn(true);

        userService.seedInitialUser();

        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Registers new user with role USER and encrypted password")
    void testRegisterSuccess() {
        when(userRepository.existsByUsername("bob")).thenReturn(false);
        when(passwordEncoder.encode("Secret123!")).thenReturn("hashed_pass");

        RegisterRequest request = new RegisterRequest("bob", "Secret123!");
        UserResponse response = userService.register(request);

        assertNotNull(response);
        assertEquals("bob", response.username());
        assertEquals(List.of("USER"), response.roles());
        verify(userRepository).save(any(User.class));
    }

    @Test
    @DisplayName("Throws UserAlreadyExistsException when username is taken")
    void testRegisterConflict() {
        when(userRepository.existsByUsername("bob")).thenReturn(true);

        RegisterRequest request = new RegisterRequest("bob", "Secret123!");
        assertThrows(UserAlreadyExistsException.class, () -> userService.register(request));
    }

    @Test
    @DisplayName("Throws RegistrationDisabledException when registration is disabled")
    void testRegisterDisabled() {
        AppProperties disabledProps = new AppProperties(
                null,
                new AppProperties.SecurityProperties(false, null),
                null, null, null
        );
        UserService disabledService = new UserService(userRepository, passwordEncoder, disabledProps);

        RegisterRequest request = new RegisterRequest("bob", "Secret123!");
        assertThrows(RegistrationDisabledException.class, () -> disabledService.register(request));
    }
}
