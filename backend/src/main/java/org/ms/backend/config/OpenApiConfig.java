package org.ms.backend.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String BASIC_AUTH_SCHEME_NAME = "basicAuth";

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Moroccan Darija Translator API")
                        .version("1.0.0")
                        .description("RESTful service providing LLM-powered translation from any language into Moroccan Arabic (Darija) in Arabic or Arabizi/Latin scripts.")
                        .contact(new Contact().name("Darija Translator Project"))
                        .license(new License().name("MIT")))
                .addSecurityItem(new SecurityRequirement().addList(BASIC_AUTH_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(BASIC_AUTH_SCHEME_NAME, new SecurityScheme()
                                .name(BASIC_AUTH_SCHEME_NAME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("basic")
                                .description("HTTP Basic authentication using username and password")));
    }
}
