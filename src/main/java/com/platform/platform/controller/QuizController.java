package com.platform.platform.controller;

import com.platform.platform.Services.QuizService;
import com.platform.platform.entity.Question;
import com.platform.platform.entity.Quiz;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.dto.QuestionDTO;
import org.springframework.security.core.Authentication;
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
    public Quiz createNewQuiz(@RequestBody Map<String, String> request, Authentication auth) {
        CustomUserDetails me = (CustomUserDetails) auth.getPrincipal();
        Integer teacherId = "TEACHER".equals(me.getUserRole()) ? me.getUserId() : null;
        return quizService.createNewQuiz(request.get("name"), request.get("subject"), teacherId);
    }

    /** The caller's own quiz: a teacher's newest, a student's enrolled-course quiz. */
    @GetMapping("/active")
    public ResponseEntity<Quiz> getActiveQuiz(Authentication auth) {
        CustomUserDetails me = (CustomUserDetails) auth.getPrincipal();
        Quiz quiz = quizService.getActiveQuizFor(me.getUserId(), me.getUserRole());
        if (quiz == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(quiz);
    }

    @PostMapping("/questions")
    public ResponseEntity<?> addQuestionToActiveQuiz(@RequestBody Question question, Authentication auth) {
        Quiz quiz = ownedQuiz(auth);
        if (quiz == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You have no quiz of your own to add questions to"));
        }
        question.setQuiz(quiz);
        question.setQuestionBank(quiz.getQuestionBank());
        return ResponseEntity.ok(quizService.saveQuestion(question));
    }

    @DeleteMapping("/questions/{questionId}")
    public ResponseEntity<?> deleteQuestionFromActiveQuiz(@PathVariable int questionId, Authentication auth) {
        Quiz quiz = ownedQuiz(auth);
        if (quiz == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        quizService.deleteQuestionInQuiz(quiz, questionId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/questions/{questionId}")
    public ResponseEntity<?> updateQuestionInActiveQuiz(
            @PathVariable int questionId,
            @RequestBody Question updatedQuestion,
            Authentication auth) {
        Quiz quiz = ownedQuiz(auth);
        if (quiz == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(quizService.updateQuestionInQuiz(quiz, questionId, updatedQuestion));
    }

    /**
     * The quiz this caller may author. Admins get the newest quiz; a teacher
     * gets their own, and an empty one means they have none yet.
     */
    private Quiz ownedQuiz(Authentication auth) {
        CustomUserDetails me = (CustomUserDetails) auth.getPrincipal();
        if ("ADMIN".equals(me.getUserRole())) {
            return quizService.getActiveQuiz();
        }
        return quizService.getActiveQuizFor(me.getUserId(), me.getUserRole());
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
