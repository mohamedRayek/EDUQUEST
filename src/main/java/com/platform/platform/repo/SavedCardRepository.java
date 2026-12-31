package com.platform.platform.repo;

import com.platform.platform.entity.SavedCard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SavedCardRepository extends JpaRepository<SavedCard, Integer> {

    List<SavedCard> findByOwnerRoleAndOwnerIdOrderByCreatedAtDesc(String ownerRole, Integer ownerId);
}
