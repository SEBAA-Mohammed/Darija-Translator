package org.ms.backend.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.io.File;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class DatabaseConfig {

    private static final Logger log = LoggerFactory.getLogger(DatabaseConfig.class);

    @Value("${spring.datasource.url:jdbc:sqlite:./data/app.db}")
    private String datasourceUrl;

    @PostConstruct
    public void ensureDatabaseDirectoryExists() {
        if (datasourceUrl != null && datasourceUrl.startsWith("jdbc:sqlite:")) {
            String dbPath = datasourceUrl.substring("jdbc:sqlite:".length()).trim();
            if (!dbPath.isEmpty() && !dbPath.equals(":memory:")) {
                Path path = Paths.get(dbPath);
                Path parent = path.getParent();
                if (parent != null) {
                    File parentDir = parent.toFile();
                    if (!parentDir.exists()) {
                        boolean created = parentDir.mkdirs();
                        if (created) {
                            log.info("Created SQLite database directory: {}", parentDir.getAbsolutePath());
                        }
                    }
                }
            }
        }
    }
}
