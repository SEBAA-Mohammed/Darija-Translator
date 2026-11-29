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
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;

@Component
@ConditionalOnProperty(name = "app.llm.provider", havingValue = "gemini", matchIfMissing = true)
public class GeminiLlmClient implements LlmClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiLlmClient.class);
    private static final String GEMINI_API_URL_TEMPLATE = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";

    private final RestClient restClient;
    private final AppProperties.GeminiProperties geminiConfig;

    @Autowired
    public GeminiLlmClient(AppProperties appProperties, RestClient.Builder restClientBuilder) {
        this(appProperties, buildRestClient(appProperties.llm().gemini(), restClientBuilder));
    }

    public GeminiLlmClient(AppProperties appProperties, RestClient restClient) {
        this.geminiConfig = appProperties.llm().gemini();
        this.restClient = restClient;
    }

    private static RestClient buildRestClient(AppProperties.GeminiProperties geminiConfig, RestClient.Builder builder) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(Math.max(1, geminiConfig.connectTimeoutSeconds())));
        requestFactory.setReadTimeout(Duration.ofSeconds(Math.max(1, geminiConfig.readTimeoutSeconds())));
        return builder.requestFactory(requestFactory).build();
    }

    @Override
    public String getModelName() {
        return geminiConfig.model();
    }

    @Override
    public String generate(String systemPrompt, String userPrompt) {
        String apiKey = geminiConfig.apiKey();
        if (apiKey == null || apiKey.isBlank()) {
            throw new LlmException("Gemini API key is not configured. Please set the GEMINI_API_KEY environment variable.");
        }

        GeminiApiRequest request = new GeminiApiRequest(
                List.of(new Content("user", List.of(new Part(userPrompt)))),
                new Content(null, List.of(new Part(systemPrompt))),
                new GenerationConfig("application/json", 0.3)
        );

        return executeWithRetry(request, apiKey);
    }

    private String executeWithRetry(GeminiApiRequest request, String apiKey) {
        int maxAttempts = 2;
        long backoffMs = 500;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                GeminiApiResponse response = restClient.post()
                        .uri(GEMINI_API_URL_TEMPLATE, geminiConfig.model())
                        .header("x-goog-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(request)
                        .retrieve()
                        .body(GeminiApiResponse.class);

                return extractTextFromResponse(response);
            } catch (HttpClientErrorException.TooManyRequests | HttpServerErrorException ex) {
                log.warn("Gemini API attempt {} failed with status {}. Upstream error: {}",
                        attempt, ex.getStatusCode(), ex.getMessage());
                if (attempt < maxAttempts) {
                    try {
                        Thread.sleep(backoffMs);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new LlmException("Thread interrupted while waiting to retry Gemini API call", ie);
                    }
                } else {
                    throw new LlmException("Gemini API upstream error after retry: " + ex.getStatusCode().value(), ex);
                }
            } catch (HttpClientErrorException ex) {
                log.error("Gemini API client error: {}", ex.getStatusCode());
                throw new LlmException("Gemini API returned error: " + ex.getStatusCode().value(), ex);
            } catch (ResourceAccessException ex) {
                log.error("Network or timeout error calling Gemini API: {}", ex.getMessage());
                throw new LlmException("Network or timeout error calling Gemini API: " + ex.getMessage(), ex);
            } catch (Exception ex) {
                if (ex instanceof LlmException llmEx) {
                    throw llmEx;
                }
                log.error("Unexpected error executing Gemini API call: {}", ex.getMessage());
                throw new LlmException("Failed to call Gemini API: " + ex.getMessage(), ex);
            }
        }

        throw new LlmException("Gemini API call exhausted all retry attempts");
    }

    private String extractTextFromResponse(GeminiApiResponse response) {
        if (response == null || response.candidates() == null || response.candidates().isEmpty()) {
            throw new LlmException("Received empty response candidates from Gemini API");
        }

        Candidate candidate = response.candidates().get(0);
        if (candidate.content() == null || candidate.content().parts() == null || candidate.content().parts().isEmpty()) {
            throw new LlmException("Received empty content parts in Gemini API response");
        }

        String text = candidate.content().parts().get(0).text();
        if (text == null || text.isBlank()) {
            throw new LlmException("Received blank translation text from Gemini API");
        }

        return text;
    }

    // Gemini API Request/Response DTO records
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record GeminiApiRequest(
            List<Content> contents,
            Content systemInstruction,
            GenerationConfig generationConfig
    ) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Content(
            String role,
            List<Part> parts
    ) {}

    public record Part(String text) {}

    public record GenerationConfig(
            String responseMimeType,
            double temperature
    ) {}

    public record GeminiApiResponse(
            List<Candidate> candidates
    ) {}

    public record Candidate(
            Content content,
            String finishReason
    ) {}
}
