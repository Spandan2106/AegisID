package com.AegisID.backend.verification.controller;

import com.AegisID.backend.asset.entity.DigitalAsset;
import com.AegisID.backend.asset.repsitory.DigitalAssetRepository;
import com.AegisID.backend.blockchain.service.BlockchainVerificationService;
import com.AegisID.backend.credential.entity.VerifiableCredential;
import com.AegisID.backend.credential.repository.VerifiableCredentialRepository;
import com.AegisID.backend.identity.entity.Identity;
import com.AegisID.backend.identity.repository.IdentityRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
            return ResponseEntity.ok(result);
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported verification type");
    }
}
