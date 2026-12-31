package com.platform.platform.Services;

import com.platform.platform.entity.Question;
import com.platform.platform.entity.QuestionBank;
import com.platform.platform.entity.Course;
import com.platform.platform.entity.Quiz;
import com.platform.platform.repo.QuestionBankRepository;
import com.platform.platform.repo.TeacherRepository;
import com.platform.platform.repo.CourseRepository;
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
    private final TeacherRepository teacherRepository;
    private final CourseRepository courseRepository;

    public QuizService(QuizRepository quizRepository,
                       QuestionRepository questionRepository,
                       QuestionBankRepository questionBankRepository,
                       TeacherRepository teacherRepository,
                       CourseRepository courseRepository) {
        this.quizRepository = quizRepository;
        this.questionRepository = questionRepository;
        this.questionBankRepository = questionBankRepository;
        this.teacherRepository = teacherRepository;
        this.courseRepository = courseRepository;
    }

    /**
     * The "active" quiz is the newest one in the database. It used to be a field
     * on this singleton service, which meant it vanished on restart and two
     * requests could fight over it.
     */
    /**
     * The quiz a caller is working on.
     *
     * It used to be "the newest quiz in the whole database", so every teacher
     * and every student shared one quiz and any teacher could edit another
     * teacher's questions. Now a teacher gets their own newest quiz, a student
     * gets the newest quiz of a course they are enrolled in, and an admin gets
     * the newest overall.
     */
    @Transactional(readOnly = true)
    public Quiz getActiveQuizFor(Integer userId, String role) {
        if ("TEACHER".equals(role) && userId != null) {
            return quizRepository.findTopByTeacherIdOrderByIdDesc(userId).orElse(null);
        }
        if ("STUDENT".equals(role) && userId != null) {
            Quiz newest = null;
            for (Course course : courseRepository.findAll()) {
                if (course.getStudents() == null || course.getQuizzes() == null) {
                    continue;
                }
                boolean enrolled = course.getStudents().stream()
                        .anyMatch(s -> s.getId() != null && s.getId().equals(userId));
                if (!enrolled) {
                    continue;
                }
                for (Quiz quiz : course.getQuizzes()) {
                    if (newest == null || (quiz.getId() != null && quiz.getId() > newest.getId())) {
                        newest = quiz;
                    }
                }
            }
            return newest;
        }
        return quizRepository.findTopByOrderByIdDesc();
    }

    /** Kept for internal callers that already resolved the caller's quiz. */
    @Transactional(readOnly = true)
    public Quiz getActiveQuiz() {
        return quizRepository.findTopByOrderByIdDesc();
    }

    @Transactional
    public Quiz createNewQuiz(String name, String subject, Integer teacherId) {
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
        if (teacherId != null) {
            quiz.setTeacher(teacherRepository.findById(teacherId).orElse(null));
        }

        return quizRepository.save(quiz);
    }

    /** Saves a question into the quiz the caller owns. */
    @Transactional
    public Question saveQuestion(Question question) {
        return questionRepository.save(question);
    }

    /** Deletes a question only if it is inside the given (owned) quiz. */
    @Transactional
    public void deleteQuestionInQuiz(Quiz quiz, int questionId) {
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        if (question.getQuiz() == null || !quiz.getId().equals(question.getQuiz().getId())) {
            throw new IllegalArgumentException("That question is not in your quiz");
        }
        questionRepository.delete(question);
    }

    /** Updates a question only if it is inside the given (owned) quiz. */
    @Transactional
    public Question updateQuestionInQuiz(Quiz quiz, int questionId, Question updated) {
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        if (question.getQuiz() == null || !quiz.getId().equals(question.getQuiz().getId())) {
            throw new IllegalArgumentException("That question is not in your quiz");
        }
        question.setQuestion(updated.getQuestion());
        question.setOption1(updated.getOption1());
        question.setOption2(updated.getOption2());
        question.setOption3(updated.getOption3());
        question.setOption4(updated.getOption4());
        question.setRightChoice(updated.getRightChoice());
        return questionRepository.save(question);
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
