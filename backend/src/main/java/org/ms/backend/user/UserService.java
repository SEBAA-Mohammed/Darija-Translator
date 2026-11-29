package org.ms.backend.user;

import org.ms.backend.config.AppProperties;
import org.ms.backend.dto.RegisterRequest;
import org.ms.backend.dto.UserResponse;
import org.ms.backend.exception.RegistrationDisabledException;
import org.ms.backend.exception.UserAlreadyExistsException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, AppProperties appProperties) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.appProperties = appProperties;
    }

    @Override
    public void run(String... args) {
        seedInitialUser();
    }

    public void seedInitialUser() {
        AppProperties.SecurityProperties security = appProperties.security();
        if (security == null) {
            return;
        }

        AppProperties.SeedUserProperties seedUser = security.seedUser();
        if (seedUser == null) {
            return;
        }

        String username = seedUser.username();
        String password = seedUser.password();

        if (username != null && !username.isBlank() && password != null && !password.isBlank()) {
            if (!userRepository.existsByUsername(username)) {
                String hash = passwordEncoder.encode(password);
                User user = User.create(username.trim(), hash, "ADMIN,USER");
                userRepository.save(user);
                log.info("Seeded initial admin user '{}' with roles [ADMIN, USER]", username);
            }
        }
    }

    public UserResponse register(RegisterRequest request) {
        if (!appProperties.security().registrationEnabled()) {
            throw new RegistrationDisabledException("User registration is currently disabled");
        }

        String username = request.username().trim();
        if (userRepository.existsByUsername(username)) {
            throw new UserAlreadyExistsException("Username '" + username + "' is already taken");
        }

        String encodedPassword = passwordEncoder.encode(request.password());
        User user = User.create(username, encodedPassword, "USER");
        userRepository.save(user);
        log.info("Registered new user '{}' with role USER", username);

        return new UserResponse(username, List.of("USER"));
    }
}
