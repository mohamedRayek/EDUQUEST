package com.platform.platform.Services;

import com.platform.platform.entity.Payment;
import com.platform.platform.entity.SavedCard;
import com.platform.platform.entity.Withdrawal;
import com.platform.platform.entity.dto.SavedCardDTO;
import com.platform.platform.entity.dto.WalletDTO;
import com.platform.platform.entity.dto.WithdrawalDTO;
import com.platform.platform.repo.PaymentRepository;
import com.platform.platform.repo.SavedCardRepository;
import com.platform.platform.repo.WithdrawalRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A teacher's money and a user's cards, all from rows.
 *
 * Balance = payments for this teacher's courses minus withdrawals that are not
 * rejected. Nothing is stored as a balance column, so the number on the screen
 * can always be rebuilt from the ledger.
 */
@Service
@Slf4j
public class WalletService {

    private final PaymentRepository paymentRepository;
    private final WithdrawalRepository withdrawalRepository;
    private final SavedCardRepository savedCardRepository;

    public WalletService(PaymentRepository paymentRepository,
                         WithdrawalRepository withdrawalRepository,
                         SavedCardRepository savedCardRepository) {
        this.paymentRepository = paymentRepository;
        this.withdrawalRepository = withdrawalRepository;
        this.savedCardRepository = savedCardRepository;
    }

    @Transactional(readOnly = true)
    public WalletDTO wallet(Integer teacherId) {
        double earned = 0;
        double today = 0;
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        for (Payment p : paymentRepository.findByTeacherIdOrderByCreatedAtDesc(teacherId)) {
            if (!"SUCCEEDED".equals(p.getStatus())) {
                continue;
            }
            earned += p.getAmount();
            if (p.getCreatedAt() != null && !p.getCreatedAt().isBefore(startOfDay)) {
                today += p.getAmount();
            }
        }

        double withdrawn = 0;
        for (Withdrawal w : withdrawalRepository.findByTeacherIdOrderByRequestedAtDesc(teacherId)) {
            if (!"REJECTED".equals(w.getStatus())) {
                withdrawn += w.getAmount();
            }
        }

        List<SavedCardDTO> cards = new ArrayList<>();
        for (SavedCard c : savedCardRepository.findByOwnerRoleAndOwnerIdOrderByCreatedAtDesc("TEACHER", teacherId)) {
            cards.add(toDTO(c));
        }
        return new WalletDTO(earned, today, withdrawn, earned - withdrawn, cards);
    }

    @Transactional
    public WithdrawalDTO withdraw(Integer teacherId, double amount, String method) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Amount must be more than zero");
        }
        WalletDTO w = wallet(teacherId);
        if (amount > w.balance() + 0.0001) {
            throw new IllegalArgumentException("Amount is more than the available balance");
        }
        Withdrawal row = new Withdrawal();
        row.setTeacherId(teacherId);
        row.setAmount(amount);
        row.setMethod(method == null || method.isBlank() ? "CARD" : method.trim().toUpperCase());
        row.setStatus("PENDING");
        row.setRequestedAt(LocalDateTime.now());
        row = withdrawalRepository.save(row);
        log.info("Withdrawal {} requested by teacher {} for {}", row.getId(), teacherId, amount);
        return new WithdrawalDTO(row.getId(), row.getAmount(), row.getStatus(), row.getMethod(),
                row.getRequestedAt(), row.getProcessedAt());
    }

    @Transactional(readOnly = true)
    public List<WithdrawalDTO> withdrawals(Integer teacherId) {
        List<WithdrawalDTO> out = new ArrayList<>();
        for (Withdrawal w : withdrawalRepository.findByTeacherIdOrderByRequestedAtDesc(teacherId)) {
            out.add(new WithdrawalDTO(w.getId(), w.getAmount(), w.getStatus(), w.getMethod(),
                    w.getRequestedAt(), w.getProcessedAt()));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public List<SavedCardDTO> cards(String role, Integer ownerId) {
        List<SavedCardDTO> out = new ArrayList<>();
        for (SavedCard c : savedCardRepository.findByOwnerRoleAndOwnerIdOrderByCreatedAtDesc(role, ownerId)) {
            out.add(toDTO(c));
        }
        return out;
    }

    @Transactional
    public SavedCardDTO addCard(String role, Integer ownerId, SavedCardDTO in) {
        if (in.last4() == null || !in.last4().matches("\\d{4}")) {
            throw new IllegalArgumentException("last4 must be the last four digits of the card");
        }
        if (in.brand() == null || in.brand().isBlank()) {
            throw new IllegalArgumentException("Card brand is required");
        }
        if (in.expMonth() == null || in.expMonth() < 1 || in.expMonth() > 12) {
            throw new IllegalArgumentException("Expiry month must be 1-12");
        }
        if (in.expYear() == null || in.expYear() < 2000) {
            throw new IllegalArgumentException("Expiry year is required");
        }
        SavedCard c = new SavedCard();
        c.setOwnerRole(role);
        c.setOwnerId(ownerId);
        c.setBrand(in.brand().trim().toUpperCase());
        c.setLast4(in.last4());
        c.setExpMonth(in.expMonth());
        c.setExpYear(in.expYear());
        c.setHolder(in.holder());
        boolean first = savedCardRepository.findByOwnerRoleAndOwnerIdOrderByCreatedAtDesc(role, ownerId).isEmpty();
        c.setIsDefault(first ? 1 : 0);
        c = savedCardRepository.save(c);
        return toDTO(c);
    }

    @Transactional
    public void deleteCard(String role, Integer ownerId, Integer cardId) {
        SavedCard c = savedCardRepository.findById(cardId)
                .orElseThrow(() -> new IllegalArgumentException("No such card"));
        if (!c.getOwnerRole().equals(role) || !c.getOwnerId().equals(ownerId)) {
            throw new IllegalArgumentException("That card belongs to somebody else");
        }
        savedCardRepository.delete(c);
    }

    private SavedCardDTO toDTO(SavedCard c) {
        return new SavedCardDTO(c.getId(), c.getBrand(), c.getLast4(), c.getExpMonth(),
                c.getExpYear(), c.getHolder(), c.getIsDefault() != null && c.getIsDefault() == 1);
    }
}
