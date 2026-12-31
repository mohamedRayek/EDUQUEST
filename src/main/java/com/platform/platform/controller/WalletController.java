package com.platform.platform.controller;

import com.platform.platform.Services.WalletService;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.dto.SavedCardDTO;
import com.platform.platform.entity.dto.WalletDTO;
import com.platform.platform.entity.dto.WithdrawRequest;
import com.platform.platform.entity.dto.WithdrawalDTO;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Money and cards for the signed-in account.
 *
 * A teacher sees their own balance and can request a withdrawal up to it; both
 * roles can store and remove cards. The card body carries brand, last four and
 * expiry only, so a card number never travels through this API.
 */
@RestController
@RequestMapping("/wallet")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @GetMapping
    public ResponseEntity<WalletDTO> wallet(Authentication auth) {
        CustomUserDetails me = me(auth);
        if (!"TEACHER".equals(me.getUserRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(walletService.wallet(me.getUserId()));
    }

    @GetMapping("/withdrawals")
    public ResponseEntity<List<WithdrawalDTO>> withdrawals(Authentication auth) {
        CustomUserDetails me = me(auth);
        // Withdrawals belong to a teacher id space; a student whose id happened to
        // match a teacher's would otherwise read that teacher's payouts.
        if (!"TEACHER".equals(me.getUserRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(walletService.withdrawals(me.getUserId()));
    }

    @PostMapping("/withdrawals")
    public ResponseEntity<?> withdraw(@RequestBody WithdrawRequest request, Authentication auth) {
        CustomUserDetails me = me(auth);
        if (!"TEACHER".equals(me.getUserRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        try {
            return new ResponseEntity<>(walletService.withdraw(me.getUserId(), request.amount(), request.method()),
                    HttpStatus.CREATED);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/cards")
    public ResponseEntity<List<SavedCardDTO>> cards(Authentication auth) {
        CustomUserDetails me = me(auth);
        return ResponseEntity.ok(walletService.cards(me.getUserRole(), me.getUserId()));
    }

    @PostMapping("/cards")
    public ResponseEntity<?> addCard(@RequestBody SavedCardDTO card, Authentication auth) {
        CustomUserDetails me = me(auth);
        try {
            return new ResponseEntity<>(walletService.addCard(me.getUserRole(), me.getUserId(), card),
                    HttpStatus.CREATED);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/cards/{id}")
    public ResponseEntity<?> deleteCard(@PathVariable Integer id, Authentication auth) {
        CustomUserDetails me = me(auth);
        try {
            walletService.deleteCard(me.getUserRole(), me.getUserId(), id);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private CustomUserDetails me(Authentication auth) {
        return (CustomUserDetails) auth.getPrincipal();
    }
}
