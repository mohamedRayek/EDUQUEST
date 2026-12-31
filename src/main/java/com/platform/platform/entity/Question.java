package com.platform.platform.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "question_id")
    private Integer id;

    @Column(name = "question", length = 1000)
    private String question;

    @Column(name = "choice_a", length = 1000)
    private String option1;

    @Column(name = "choice_b", length = 1000)
    private String option2;

    @Column(name = "choice_c", length = 1000)
    private String option3;

    @Column(name = "choice_d", length = 1000)
    private String option4;

    /**
     * Correct option (a-d). Nullable on purpose: a question without an answer
     * key is "ungraded" instead of silently scoring everyone wrong, which is
     * what the old primitive char did (missing value became '\u0000').
     */
    @Column(name = "right_choice")
    private Character rightChoice;

    @Column(name = "subject")
    private String subject;

    @Column(name = "lesson_name")
    private String lessonName;

    @Column(name = "course")
    private String course;

    @ManyToOne
    @JoinColumn(name = "quiz_id")
    @JsonIgnore
    private Quiz quiz;

    @ManyToOne
    @JoinColumn(name = "question_bank_id")
    @JsonIgnore
    private QuestionBank questionBank;
}
