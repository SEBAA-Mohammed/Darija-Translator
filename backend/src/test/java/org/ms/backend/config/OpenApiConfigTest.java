package org.ms.backend.config;

import io.swagger.v3.oas.models.OpenAPI;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class OpenApiConfigTest {

    private final OpenApiConfig openApiConfig = new OpenApiConfig();

    @Test
    @DisplayName("OpenAPI configuration registers Basic auth security scheme")
    void testOpenApiConfiguration() {
        OpenAPI openAPI = openApiConfig.customOpenAPI();
        assertNotNull(openAPI);
        assertNotNull(openAPI.getInfo());
        assertEquals("Moroccan Darija Translator API", openAPI.getInfo().getTitle());

        assertNotNull(openAPI.getComponents());
        assertTrue(openAPI.getComponents().getSecuritySchemes().containsKey(OpenApiConfig.BASIC_AUTH_SCHEME_NAME));
        assertEquals("basic", openAPI.getComponents().getSecuritySchemes().get(OpenApiConfig.BASIC_AUTH_SCHEME_NAME).getScheme());
    }
}
