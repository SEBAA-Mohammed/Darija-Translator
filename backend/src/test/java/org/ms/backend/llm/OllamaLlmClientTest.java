package org.ms.backend.llm;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.ms.backend.config.AppProperties;
import org.ms.backend.exception.LlmException;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class OllamaLlmClientTest {

    private AppProperties createAppProperties() {
        return new AppProperties(
                new AppProperties.LlmProperties(
                        "ollama",
                        null,
                        new AppProperties.OllamaProperties("http://localhost:11434", "qwen2.5:3b", 2, 5)
                ),
                null, null, null, null
        );
    }

    @Test
    @DisplayName("Successfully calls Ollama chat endpoint and returns text")
    void testSuccessfulGeneration() {
        AppProperties properties = createAppProperties();
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:11434");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RestClient restClient = builder.build();

        OllamaLlmClient client = new OllamaLlmClient(properties, restClient);

        String responseJson = """
                {
                  "model": "qwen2.5:3b",
                  "message": {
                    "role": "assistant",
                    "content": "{\\"detectedSourceLanguage\\": \\"English\\", \\"translation\\": \\"Salam\\"}"
                  },
                  "done": true
                }
                """;

        server.expect(requestTo("http://localhost:11434/api/chat"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        String result = client.generate("system", "hello");

        assertNotNull(result);
        assertTrue(result.contains("Salam"));
        server.verify();
    }

    @Test
    @DisplayName("Throws LlmException when Ollama server returns 500 error")
    void testOllamaServerError() {
        AppProperties properties = createAppProperties();
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:11434");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RestClient restClient = builder.build();

        OllamaLlmClient client = new OllamaLlmClient(properties, restClient);

        server.expect(requestTo("http://localhost:11434/api/chat"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withServerError());

        assertThrows(LlmException.class, () -> client.generate("system", "hello"));
        server.verify();
    }
}
