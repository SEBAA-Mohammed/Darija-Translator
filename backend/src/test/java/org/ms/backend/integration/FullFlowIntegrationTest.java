package org.ms.backend.integration;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.CleanupMode;
import org.junit.jupiter.api.io.TempDir;
import org.ms.backend.BackendApplication;
import org.ms.backend.config.TestLlmConfig;
import org.ms.backend.dto.RegisterRequest;
import org.ms.backend.dto.TranslationRequest;
import org.ms.backend.dto.TranslationResponse;
import org.ms.backend.dto.UserResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = BackendApplication.class,
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import(TestLlmConfig.class)
public class FullFlowIntegrationTest {

    @TempDir(cleanup = CleanupMode.NEVER)
    static Path tempDir;

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url",
                () -> "jdbc:sqlite:" + tempDir.resolve("full-flow.db").toAbsolutePath());
    }

    private String baseUrl() {
        return "http://localhost:" + port + "/api";
    }

    private HttpHeaders basicAuthHeaders(String username, String password) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBasicAuth(username, password);
        headers.setContentType(MediaType.APPLICATION_JSON);
        return headers;
    }

    @Test
    void fullUserJourney() {
        // 1. Register a new user
        RegisterRequest reg = new RegisterRequest("alice", "Secret123!");
        ResponseEntity<UserResponse> regResp = restTemplate.postForEntity(
                baseUrl() + "/auth/register", reg, UserResponse.class);
        assertThat(regResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(regResp.getBody()).isNotNull();
        assertThat(regResp.getBody().username()).isEqualTo("alice");

        // 2. Authenticate and call /me
        HttpEntity<Void> meEntity = new HttpEntity<>(basicAuthHeaders("alice", "Secret123!"));
        ResponseEntity<UserResponse> meResp = restTemplate.exchange(
                baseUrl() + "/me", HttpMethod.GET, meEntity, UserResponse.class);
        assertThat(meResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(meResp.getBody()).isNotNull();
        assertThat(meResp.getBody().username()).isEqualTo("alice");

        // 3. Translate text
        TranslationRequest tr = new TranslationRequest("Hello", "auto", "arabic");
        HttpEntity<TranslationRequest> translateEntity = new HttpEntity<>(tr, basicAuthHeaders("alice", "Secret123!"));
        ResponseEntity<TranslationResponse> translateResp = restTemplate.exchange(
                baseUrl() + "/translate", HttpMethod.POST, translateEntity, TranslationResponse.class);
        assertThat(translateResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(translateResp.getBody()).isNotNull();
        assertThat(translateResp.getBody().originalText()).isEqualTo("Hello");
        assertThat(translateResp.getBody().translation()).isNotBlank();
        assertThat(translateResp.getBody().detectedSourceLanguage()).isNotBlank();
    }
}
