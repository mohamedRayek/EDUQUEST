package com.platform.platform.Services;

import com.platform.platform.entity.Question;
import com.platform.platform.entity.QuestionBank;
import com.platform.platform.entity.Quiz;
import com.platform.platform.repo.QuestionBankRepository;
import com.platform.platform.repo.QuestionRepository;
import com.platform.platform.repo.QuizRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class QuizService {

    private final QuizRepository quizRepository;
    private final QuestionRepository questionRepository;
    private final QuestionBankRepository questionBankRepository;

    public QuizService(QuizRepository quizRepository,
                       QuestionRepository questionRepository,
                       QuestionBankRepository questionBankRepository) {
        this.quizRepository = quizRepository;
        this.questionRepository = questionRepository;
        this.questionBankRepository = questionBankRepository;
    }

    /**
     * The "active" quiz is the newest one in the database. It used to be a field
     * on this singleton service, which meant it vanished on restart and two
     * requests could fight over it.
     */
    @Transactional(readOnly = true)
    public Quiz getActiveQuiz() {
        return quizRepository.findTopByOrderByIdDesc();
    }

    @Transactional
    public Quiz createNewQuiz(String name, String subject) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Quiz name is required");
        }
        if (subject == null || subject.isBlank()) {
            throw new IllegalArgumentException("Quiz subject is required");
        }

        // Reuse the question bank for the subject instead of inserting a new
        // empty bank on every call.
        QuestionBank questionBank = questionBankRepository.findBySubject(subject).stream()
                .findFirst()
                .orElseGet(() -> {
                    QuestionBank bank = new QuestionBank();
                    bank.setSubject(subject);
                    return questionBankRepository.save(bank);
                });

        Quiz quiz = new Quiz();
        quiz.setName(name);
        quiz.setSubject(subject);
        quiz.setQuestionBank(questionBank);

        return quizRepository.save(quiz);
    }

    @Transactional
    public Question addQuestionToActiveQuiz(Question question) {
        Quiz activeQuiz = getActiveQuiz();
        if (activeQuiz == null) {
            throw new IllegalStateException("No active quiz found");
        }
        question.setQuiz(activeQuiz);
        question.setQuestionBank(activeQuiz.getQuestionBank());
        return questionRepository.save(question);
    }

    @Transactional
    public void deleteQuestionFromActiveQuiz(int questionId) {
        Quiz activeQuiz = getActiveQuiz();
        if (activeQuiz == null) {
            throw new IllegalStateException("No active quiz found");
        }

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));

        if (!belongsToActiveQuiz(question, activeQuiz)) {
            throw new IllegalArgumentException("Question doesn't belong to active quiz");
        }
        questionRepository.delete(question);
    }

    @Transactional
    public Question updateQuestionInActiveQuiz(int questionId, Question updatedQuestion) {
        Quiz activeQuiz = getActiveQuiz();
        if (activeQuiz == null) {
            throw new IllegalStateException("No active quiz found");
        }

        Question existing = questionRepository.findById(questionId)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));

        if (!belongsToActiveQuiz(existing, activeQuiz)) {
            throw new IllegalArgumentException("Question doesn't belong to active quiz");
        }

        existing.setQuestion(updatedQuestion.getQuestion());
        existing.setOption1(updatedQuestion.getOption1());
        existing.setOption2(updatedQuestion.getOption2());
        existing.setOption3(updatedQuestion.getOption3());
        existing.setOption4(updatedQuestion.getOption4());
        existing.setRightChoice(updatedQuestion.getRightChoice());
        existing.setSubject(updatedQuestion.getSubject());
        existing.setLessonName(updatedQuestion.getLessonName());
        existing.setCourse(updatedQuestion.getCourse());
        return questionRepository.save(existing);
    }

    private boolean belongsToActiveQuiz(Question question, Quiz activeQuiz) {
        return question.getQuiz() != null
                && question.getQuiz().getId() != null
                && question.getQuiz().getId().equals(activeQuiz.getId());
    }

    @Transactional(readOnly = true)
    public List<Question> getQuestionsInActiveQuiz() {
        Quiz activeQuiz = getActiveQuiz();
        if (activeQuiz == null) {
            throw new IllegalStateException("No active quiz found");
        }
        return questionRepository.findByQuizId(activeQuiz.getId());
    }

    @Transactional(readOnly = true)
    public List<Question> getQuestionsByQuizId(int quizId) {
        return questionRepository.findByQuizId(quizId);
    }

    @Transactional(readOnly = true)
    public Question getQuestionById(int questionId) {
        return questionRepository.findById(questionId)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
    }

    public static class QuestionNotFoundException extends RuntimeException {
        public QuestionNotFoundException(String message) {
            super(message);
        }
    }
}
