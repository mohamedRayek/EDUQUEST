package com.platform.platform.entity.dto;

import com.platform.platform.entity.Question;

/**
 * A question as a student is allowed to see it: no answer key.
 * Anything that serialises questions to a STUDENT uses this.
 */
public record QuestionDTO(
        Integer id,
        String question,
        String option1,
        String option2,
        String option3,
        String option4,
        String subject,
        String lessonName,
        String course
) {
    public static QuestionDTO from(Question q) {
        return new QuestionDTO(
                q.getId(),
                q.getQuestion(),
                q.getOption1(),
                q.getOption2(),
                q.getOption3(),
                q.getOption4(),
                q.getSubject(),
                q.getLessonName(),
                q.getCourse()
        );
    }
}
