package com.platform.platform.controller;

import com.platform.platform.Services.QuizService;
import com.platform.platform.entity.Question;
import com.platform.platform.entity.Quiz;
import com.platform.platform.entity.dto.QuestionDTO;
import lombok.Data;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/quizzes")
public class QuizController {

    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    // إنشاء امتحان جديد - teacher/admin only (see SecurityConfig)
    @PostMapping("/create")
    public Quiz createNewQuiz(@RequestBody Map<String, String> request) {
        return quizService.createNewQuiz(request.get("name"), request.get("subject"));
    }

    @GetMapping("/active")
    public Quiz getActiveQuiz() {
        return quizService.getActiveQuiz();
    }

    @PostMapping("/questions")
    public Question addQuestionToActiveQuiz(@RequestBody Question question) {
        return quizService.addQuestionToActiveQuiz(question);
    }

    @DeleteMapping("/questions/{questionId}")
    public void deleteQuestionFromActiveQuiz(@PathVariable int questionId) {
        quizService.deleteQuestionFromActiveQuiz(questionId);
    }

    @PutMapping("/questions/{questionId}")
    public Question updateQuestionInActiveQuiz(
            @PathVariable int questionId,
            @RequestBody Question updatedQuestion) {
        return quizService.updateQuestionInActiveQuiz(questionId, updatedQuestion);
    }

    /**
     * Questions for the active quiz WITHOUT the answer key. This endpoint is
     * readable by students, so rightChoice must not leave the server.
     */
    @GetMapping("/questions")
    public List<QuestionDTO> getQuestionsInActiveQuiz() {
        return quizService.getQuestionsInActiveQuiz().stream()
                .map(QuestionDTO::from)
                .toList();
    }

    @PostMapping("/submit")
    public ResponseEntity<QuizResult> calculateQuizResult(@RequestBody List<StudentAnswer> studentAnswers) {
        try {
            Quiz activeQuiz = quizService.getActiveQuiz();
            if (activeQuiz == null) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new QuizResult("No active quiz found", 0, 0, 0, 0));
            }

            List<Question> allQuestions = quizService.getQuestionsByQuizId(activeQuiz.getId());
            Map<Integer, Question> questionMap = allQuestions.stream()
                    .collect(Collectors.toMap(Question::getId, Function.identity()));

            int totalQuestions = allQuestions.size();
            int correctCount = 0;
            int attemptedQuestions = 0;

            for (StudentAnswer answer : studentAnswers) {
                Question question = questionMap.get(answer.getQuestionId());
                if (question != null) {
                    attemptedQuestions++;
                    // A question with no answer key counts as unattempted, not as
                    // "everyone got it wrong" (that was the old '\u0000' char).
                    Character right = question.getRightChoice();
                    if (right != null
                            && Character.toLowerCase(right)
                            == Character.toLowerCase(answer.getSelectedAnswer())) {
                        correctCount++;
                    }
                }
            }

            double scorePercentage = totalQuestions > 0
                    ? ((double) correctCount / totalQuestions) * 100
                    : 0;

            return ResponseEntity.ok(new QuizResult(
                    "Quiz results calculated",
                    correctCount,
                    totalQuestions,
                    scorePercentage,
                    attemptedQuestions));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new QuizResult("Error calculating results: " + e.getMessage(),
                            0, 0, 0, 0));
        }
    }

    @Data
    public static class StudentAnswer {
        private int questionId;
        private char selectedAnswer;
    }

    @Data
    public static class QuizResult {
        private String message;
        private int correctAnswers;
        private int totalQuestions;
        private double scorePercentage;
        private int attemptedQuestions;

        public QuizResult(String message, int correctAnswers,
                          int totalQuestions, double scorePercentage,
                          int attemptedQuestions) {
            this.message = message;
            this.correctAnswers = correctAnswers;
            this.totalQuestions = totalQuestions;
            this.scorePercentage = scorePercentage;
            this.attemptedQuestions = attemptedQuestions;
        }
    }
}
