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
@RequestMapping("/api/verification")
public class VerificationController {
    private final IdentityRepository identityRepository;
    private final VerifiableCredentialRepository credentialRepository;
    private final DigitalAssetRepository assetRepository;
    private final BlockchainVerificationService blockchainVerificationService;

    public VerificationController(
            IdentityRepository identityRepository,
            VerifiableCredentialRepository credentialRepository,
            DigitalAssetRepository assetRepository,
            BlockchainVerificationService blockchainVerificationService) {
        this.identityRepository = identityRepository;
        this.credentialRepository = credentialRepository;
        this.assetRepository = assetRepository;
        this.blockchainVerificationService = blockchainVerificationService;
    }

    @GetMapping("/{type}/{id}")
    public ResponseEntity<Map<String, Object>> verify(
            @PathVariable String type,
            @PathVariable String id) throws Exception {
        String normalizedType = type == null ? "" : type.toLowerCase();
        Map<String, Object> result = new LinkedHashMap<>();

        if ("credential".equals(normalizedType)) {
            Long credentialId;
            try {
                credentialId = Long.parseLong(id);
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Credential id must be numeric");
            }
            VerifiableCredential credential = credentialRepository.findById(credentialId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Credential record not found"));
            try {
                return ResponseEntity.ok(blockchainVerificationService.verifyCredentialOnBlockchain(credentialId));
            } catch (Exception exception) {
                result.put("valid", false);
                result.put("databaseStatus", credential.getStatus().toString());
                result.put("blockchainAvailable", false);
                result.put("message", "Blockchain verification infrastructure is unavailable");
                return ResponseEntity.ok(result);
            }
        }

        if ("identity".equals(normalizedType)) {
            Long identityId;
            try {
                identityId = Long.parseLong(id);
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Identity id must be numeric");
            }
            Identity identity = identityRepository.findById(identityId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Identity record not found"));
            result.put("valid", identity.getVerificationStatus() == Identity.VerificationStatus.VERIFIED
                    && identity.getIdentityStatus() == Identity.IdentityStatus.ACTIVE);
            result.put("verificationStatus", identity.getVerificationStatus());
            result.put("identityStatus", identity.getIdentityStatus());
            result.put("did", identity.getDid());
            result.put("message", "Identity state verified from PostgreSQL records");
            return ResponseEntity.ok(result);
        }

        if ("asset".equals(normalizedType)) {
            Long assetId;
            try {
                assetId = Long.parseLong(id);
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Asset id must be numeric");
            }
            DigitalAsset asset = assetRepository.findById(assetId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Asset record not found"));
            boolean valid = "ACTIVE".equalsIgnoreCase(asset.getStatus());
            result.put("valid", valid);
            result.put("status", asset.getStatus());
            result.put("assetId", asset.getAssetId());
            result.put("assetHash", asset.getAssetHash());
            result.put("message", "Asset state verified from PostgreSQL records; blockchain proof is not asserted");
            return ResponseEntity.ok(result);
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported verification type");
    }
}
