package com.AegisID.backend.verification.controller;

import com.AegisID.backend.asset.entity.DigitalAsset;
            return ResponseEntity.ok(result);
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported verification type");
    }
}
