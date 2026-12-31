package com.platform.platform.entity.dto;

import com.platform.platform.entity.QuestionBank;

import java.util.List;

public record QuestionBankDTO(
        Integer id,
        String subject,
        List<QuestionDTO> questions
) {
    public static QuestionBankDTO from(QuestionBank bank) {
        return new QuestionBankDTO(
                bank.getId(),
                bank.getSubject(),
                bank.getQuestions() == null
                        ? List.of()
                        : bank.getQuestions().stream().map(QuestionDTO::from).toList()
        );
    }
}
