            return ResponseEntity.ok(result);
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported verification type");
    }
}
