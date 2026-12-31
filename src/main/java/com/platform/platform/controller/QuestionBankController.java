package com.platform.platform.controller;

import com.platform.platform.Services.QuestionBankService;
import com.platform.platform.entity.dto.QuestionBankDTO;
import com.platform.platform.entity.dto.QuestionBankDTOMapper;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/question-banks")
public class QuestionBankController {

    private final QuestionBankService questionBankService;
    private final QuestionBankDTOMapper questionBankDTOMapper;

    public QuestionBankController(QuestionBankService questionBankService,
                                  QuestionBankDTOMapper questionBankDTOMapper) {
        this.questionBankService = questionBankService;
        this.questionBankDTOMapper = questionBankDTOMapper;
    }

    /**
     * Returns the bank with questions stripped of their answer key: this used to
     * hand students every rightChoice.
     */
    @GetMapping("/subject/{subject}")
    public List<QuestionBankDTO> getQuestionBanksBySubject(@PathVariable String subject) {
        return questionBankService.getQuestionBanksBySubject(subject).stream()
                .map(questionBankDTOMapper)
                .toList();
    }
}
