    public ResponseEntity<Application> rejectApplication(@PathVariable Long id) {
        return ResponseEntity.ok(applicationService.reject(id));
    }
}
