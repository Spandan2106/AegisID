    @Value("${ai.gemini.api-key:}")
        result.put("analysis", text.isTextual() ? text.asText() : "No analysis returned by the AI service");
        return ResponseEntity.ok(result);
    }
}
