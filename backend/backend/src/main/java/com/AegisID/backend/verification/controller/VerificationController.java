package com.AegisID.backend.verification.controller;

import com.AegisID.backend.asset.entity.DigitalAsset;
import com.AegisID.backend.asset.repsitory.DigitalAssetRepository;
            return ResponseEntity.ok(result);
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported verification type");
    }
}
