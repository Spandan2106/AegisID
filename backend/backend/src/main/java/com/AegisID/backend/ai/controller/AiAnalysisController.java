    @Value("${ai.gemini.api-key:}")
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("analysis", text.isTextual() ? text.asText() : "No analysis returned by the AI service");
        return ResponseEntity.ok(result);
    }
}
