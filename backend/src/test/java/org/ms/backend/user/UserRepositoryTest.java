package org.ms.backend.user;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.CleanupMode;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.nio.file.Path;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@JdbcTest
@Import(UserRepository.class)
class UserRepositoryTest {

    @TempDir(cleanup = CleanupMode.NEVER)
    static Path tempDir;

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        Path dbPath = tempDir.resolve("test-user-repo.db");
        registry.add("spring.datasource.url", () -> "jdbc:sqlite:" + dbPath.toAbsolutePath());
        registry.add("spring.datasource.driver-class-name", () -> "org.sqlite.JDBC");
        registry.add("spring.sql.init.mode", () -> "always");
    }

    @Autowired
    private UserRepository userRepository;

    @Test
    @DisplayName("Saves user and finds by username case-insensitively")
    void testSaveAndFindByUsername() {
        User user = User.create("testuser", "$2a$10$dummyhash", "USER");
        User saved = userRepository.save(user);

        assertNotNull(saved.id());
        assertEquals("testuser", saved.username());

        Optional<User> found = userRepository.findByUsername("TESTUSER");
        assertTrue(found.isPresent());
        assertEquals(saved.id(), found.get().id());
        assertEquals("USER", found.get().roles());
        assertTrue(found.get().enabled());
    }

    @Test
    @DisplayName("existsByUsername returns true for existing user, false otherwise")
    void testExistsByUsername() {
        userRepository.save(User.create("bob", "$2a$10$dummy", "USER"));

        assertTrue(userRepository.existsByUsername("bob"));
        assertTrue(userRepository.existsByUsername("BOB"));
        assertFalse(userRepository.existsByUsername("charlie"));
    }

    @Test
    @DisplayName("count returns accurate user count")
    void testCount() {
        long initial = userRepository.count();
        userRepository.save(User.create("countuser1", "hash", "USER"));
        userRepository.save(User.create("countuser2", "hash", "USER"));
        assertEquals(initial + 2, userRepository.count());
    }
}
