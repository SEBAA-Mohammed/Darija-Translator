package org.ms.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.ms.backend.config.AppProperties;
import org.ms.backend.dto.TranslationRequest;
import org.ms.backend.dto.TranslationResponse;
import org.ms.backend.exception.ErrorResponse;
import org.ms.backend.exception.TextTooLongException;
import org.ms.backend.security.RateLimiterService;
import org.ms.backend.service.TranslationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Translator", description = "LLM-powered Moroccan Arabic (Darija) translation API")
public class TranslatorResource {

    private static final Logger log = LoggerFactory.getLogger(TranslatorResource.class);

    private final TranslationService translationService;
    private final RateLimiterService rateLimiterService;
    private final AppProperties appProperties;

    public TranslatorResource(TranslationService translationService,
                              RateLimiterService rateLimiterService,
                              AppProperties appProperties) {
        this.translationService = translationService;
        this.rateLimiterService = rateLimiterService;
        this.appProperties = appProperties;
    }

    @PostMapping("/translate")
    @PreAuthorize("hasRole('USER')")
    @SecurityRequirement(name = "basicAuth")
    @Operation(summary = "Translate text into Moroccan Darija", description = "Translates input text from any source language to authentic Moroccan Darija using an LLM")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Translation completed successfully",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = TranslationResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request payload or blank text",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "401", description = "Missing or invalid HTTP Basic credentials",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "413", description = "Input text exceeds maximum allowed length",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "429", description = "Too many requests (rate limit exceeded)",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "502", description = "Upstream LLM failure or malformed LLM response",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<TranslationResponse> translate(@Valid @RequestBody TranslationRequest request,
                                                         Authentication authentication) {
        String username = authentication != null ? authentication.getName() : "anonymous";
        rateLimiterService.checkRateLimit("user:" + username);

        int maxLen = appProperties.limits().maxTextLength();
        if (request.text().length() > maxLen) {
            throw new TextTooLongException("Input text exceeds maximum allowed length of " + maxLen + " characters");
        }

        long startTime = System.currentTimeMillis();
        try {
            TranslationResponse response = translationService.translate(request);
            return ResponseEntity.ok(response);
        } finally {
            long latencyMs = System.currentTimeMillis() - startTime;
            log.info("Translation completed [username={}, textLength={}, latencyMs={}]",
                    username, request.text().length(), latencyMs);
        }
    }
}
