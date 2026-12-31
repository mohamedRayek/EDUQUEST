package com.platform.platform.entity.dto;

import com.platform.platform.entity.QuestionBank;
import org.springframework.stereotype.Service;

import java.util.function.Function;

@Service
public class QuestionBankDTOMapper implements Function<QuestionBank, QuestionBankDTO> {

    @Override
    public QuestionBankDTO apply(QuestionBank questionBank) {
        return QuestionBankDTO.from(questionBank);
    }
}
