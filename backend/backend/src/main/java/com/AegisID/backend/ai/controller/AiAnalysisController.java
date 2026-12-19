    @Value("${ai.gemini.api-key:}")
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode text = root.at("/candidates/0/content/parts/0/text");
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("analysis", text.isTextual() ? text.asText() : "No analysis returned by the AI service");
        return ResponseEntity.ok(result);
    }
}
