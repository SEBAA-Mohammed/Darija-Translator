package org.ms.backend.llm;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.ms.backend.config.AppProperties;
import org.ms.backend.exception.LlmException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;

@Component
@ConditionalOnProperty(name = "app.llm.provider", havingValue = "ollama")
public class OllamaLlmClient implements LlmClient {

    private static final Logger log = LoggerFactory.getLogger(OllamaLlmClient.class);

    private final RestClient restClient;
    private final AppProperties.OllamaProperties ollamaConfig;

    @Autowired
    public OllamaLlmClient(AppProperties appProperties, RestClient.Builder restClientBuilder) {
        this(appProperties, buildRestClient(appProperties.llm().ollama(), restClientBuilder));
    }

    public OllamaLlmClient(AppProperties appProperties, RestClient restClient) {
        this.ollamaConfig = appProperties.llm().ollama();
        this.restClient = restClient;
    }

    private static RestClient buildRestClient(AppProperties.OllamaProperties config, RestClient.Builder builder) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(Math.max(1, config.connectTimeoutSeconds())));
        requestFactory.setReadTimeout(Duration.ofSeconds(Math.max(1, config.readTimeoutSeconds())));
        return builder.baseUrl(config.baseUrl()).requestFactory(requestFactory).build();
    }

    @Override
    public String getModelName() {
        return ollamaConfig.model();
    }

    @Override
    public String generate(String systemPrompt, String userPrompt) {
        OllamaChatRequest request = new OllamaChatRequest(
                ollamaConfig.model(),
                List.of(
                        new OllamaMessage("system", systemPrompt),
                        new OllamaMessage("user", userPrompt)
                ),
                "json",
                false
        );

        try {
            OllamaChatResponse response = restClient.post()
                    .uri("/api/chat")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(OllamaChatResponse.class);

            if (response == null || response.message() == null || response.message().content() == null) {
                throw new LlmException("Ollama returned an empty response body");
            }

            return response.message().content();
        } catch (ResourceAccessException ex) {
            log.error("Failed to connect to local Ollama server at {}: {}", ollamaConfig.baseUrl(), ex.getMessage());
            throw new LlmException("Unable to connect to Ollama server at " + ollamaConfig.baseUrl(), ex);
        } catch (Exception ex) {
            if (ex instanceof LlmException llmEx) {
                throw llmEx;
            }
            log.error("Ollama API request failed: {}", ex.getMessage());
            throw new LlmException("Ollama translation failed: " + ex.getMessage(), ex);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record OllamaChatRequest(
            String model,
            List<OllamaMessage> messages,
            String format,
            boolean stream
    ) {}

    public record OllamaMessage(
            String role,
            String content
    ) {}

    public record OllamaChatResponse(
            String model,
            OllamaMessage message,
            boolean done
    ) {}
}
