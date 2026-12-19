    public ResponseEntity<Application> submitApplication(@RequestBody Application application) {
        return ResponseEntity.status(HttpStatus.CREATED).body(applicationService.submit(application));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveApplication(@PathVariable Long id) {
        return ResponseEntity.ok(applicationService.approve(id));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<Application> rejectApplication(@PathVariable Long id) {
        return ResponseEntity.ok(applicationService.reject(id));
    }
}
