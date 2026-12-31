package com.platform.platform.repo;

import com.platform.platform.entity.Withdrawal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WithdrawalRepository extends JpaRepository<Withdrawal, Integer> {

    List<Withdrawal> findByTeacherIdOrderByRequestedAtDesc(Integer teacherId);
}
