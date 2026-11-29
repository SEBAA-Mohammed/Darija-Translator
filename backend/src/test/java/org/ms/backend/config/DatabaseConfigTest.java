package org.ms.backend.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.File;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertTrue;

class DatabaseConfigTest {

    @Test
    @DisplayName("Creates database parent directory if missing")
    void testEnsureDirectoryExists(@TempDir Path tempDir) {
        Path targetDb = tempDir.resolve("subfolder").resolve("test.db");
        DatabaseConfig config = new DatabaseConfig();
        ReflectionTestUtils.setField(config, "datasourceUrl", "jdbc:sqlite:" + targetDb.toAbsolutePath());

        config.ensureDatabaseDirectoryExists();

        File parentDir = targetDb.getParent().toFile();
        assertTrue(parentDir.exists());
        assertTrue(parentDir.isDirectory());
    }
}
