package org.ms.backend.config;

import org.ms.backend.llm.LlmClient;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

@TestConfiguration
public class TestLlmConfig {

    public static final String DEFAULT_STUB_JSON = """
            {
              "detectedSourceLanguage": "English",
              "translation": "السلام، كيداير؟"
            }
            """;

    @Bean
    @Primary
    public StubLlmClient stubLlmClient() {
        return new StubLlmClient();
    }

    public static class StubLlmClient implements LlmClient {
        private String response = DEFAULT_STUB_JSON;
        private RuntimeException errorToThrow = null;

        public void setResponse(String response) {
            this.response = response;
            this.errorToThrow = null;
        }

        public void setErrorToThrow(RuntimeException errorToThrow) {
            this.errorToThrow = errorToThrow;
        }

        public void reset() {
            this.response = DEFAULT_STUB_JSON;
            this.errorToThrow = null;
        }

        @Override
        public String generate(String systemPrompt, String userPrompt) {
            if (errorToThrow != null) {
                throw errorToThrow;
            }
            return response;
        }

        @Override
        public String getModelName() {
            return "stub-model";
        }
    }
}
