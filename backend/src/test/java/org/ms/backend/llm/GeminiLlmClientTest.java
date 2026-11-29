package org.ms.backend.llm;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.ms.backend.config.AppProperties;
import org.ms.backend.exception.LlmException;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class GeminiLlmClientTest {

    private AppProperties createAppProperties(String apiKey) {
        return new AppProperties(
                new AppProperties.LlmProperties(
                        "gemini",
                        new AppProperties.GeminiProperties("gemini-2.5-flash", apiKey, 2, 5),
                        new AppProperties.OllamaProperties("http://localhost:11434", "qwen2.5:3b", 2, 5)
                ),
                null, null, null, null
        );
    }

    @Test
    @DisplayName("Should throw LlmException when API key is missing or blank")
    void testMissingApiKeyThrows() {
        AppProperties properties = createAppProperties("");
        RestClient restClient = RestClient.builder().build();
        GeminiLlmClient client = new GeminiLlmClient(properties, restClient);

        assertThrows(LlmException.class, () -> client.generate("system", "hello"));
    }

    @Test
    @DisplayName("Should successfully call Gemini and extract text")
    void testSuccessfulGeneration() {
        AppProperties properties = createAppProperties("test-api-key");
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RestClient restClient = builder.build();

        GeminiLlmClient client = new GeminiLlmClient(properties, restClient);

        String responseJson = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          { "text": "{\\"detectedSourceLanguage\\": \\"English\\", \\"translation\\": \\"Salam\\"}" }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "test-api-key"))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        String result = client.generate("system prompt", "hello");

        assertNotNull(result);
        assertTrue(result.contains("Salam"));
        server.verify();
    }

    @Test
    @DisplayName("Should retry on 429 and succeed on second attempt")
    void testRetryOn429() {
        AppProperties properties = createAppProperties("test-api-key");
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RestClient restClient = builder.build();

        GeminiLlmClient client = new GeminiLlmClient(properties, restClient);

        String successJson = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          { "text": "{\\"translation\\": \\"Labas\\"}" }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"))
                .andRespond(withSuccess(successJson, MediaType.APPLICATION_JSON));

        String result = client.generate("sys", "user");
        assertTrue(result.contains("Labas"));
        server.verify();
    }

    @Test
    @DisplayName("Should throw LlmException when server returns continuous 500 error")
    void testFailureAfterRetry() {
        AppProperties properties = createAppProperties("test-api-key");
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RestClient restClient = builder.build();

        GeminiLlmClient client = new GeminiLlmClient(properties, restClient);

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"))
                .andRespond(withServerError());

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"))
                .andRespond(withServerError());

        assertThrows(LlmException.class, () -> client.generate("sys", "user"));
        server.verify();
    }
}
