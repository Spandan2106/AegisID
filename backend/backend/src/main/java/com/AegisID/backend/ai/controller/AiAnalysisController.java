package com.AegisID.backend.ai.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiAnalysisController {
    @Value("${ai.gemini.api-key:}")
    private String apiKey;

        }

        Map<String, Object> requestBody = Map.of(
                "contents", new Object[]{
                        Map.of("parts", new Object[]{Map.of("text",
                                "You are an AegisID audit assistant. Analyze only the supplied prompt and return factual compliance guidance.\n\n" + prompt)})
                });
        String json = objectMapper.writeValueAsString(requestBody);
        URI uri = URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key="
                + java.net.URLEncoder.encode(apiKey, java.nio.charset.StandardCharsets.UTF_8));

        HttpRequest request = HttpRequest.newBuilder(uri)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();
        HttpResponse<String> response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 400) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "External AI service returned HTTP " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode text = root.at("/candidates/0/content/parts/0/text");
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("analysis", text.isTextual() ? text.asText() : "No analysis returned by the AI service");
        return ResponseEntity.ok(result);
    }
}
