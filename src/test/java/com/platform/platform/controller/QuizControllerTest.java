package com.platform.platform.controller;

import com.platform.platform.Services.QuizService;
import com.platform.platform.entity.Question;
import com.platform.platform.entity.Quiz;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The answer key must never reach a student, and a question with no answer key
 * must not mark everybody wrong.
 */
@WebMvcTest(controllers = QuizController.class,
        excludeAutoConfiguration = SecurityAutoConfiguration.class)
class QuizControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private QuizService quizService;

    private Question question(Character rightChoice) {
        Question q = new Question();
        q.setId(1);
        q.setQuestion("2 + 2?");
        q.setOption1("3");
        q.setOption2("4");
        q.setOption3("5");
        q.setOption4("6");
        q.setRightChoice(rightChoice);
        q.setSubject("math");
        return q;
    }

    @Test
    void questionsEndpointDoesNotLeakTheAnswerKey() throws Exception {
        when(quizService.getQuestionsInActiveQuiz()).thenReturn(List.of(question('b')));

        mockMvc.perform(get("/quizzes/questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].question").value("2 + 2?"))
                .andExpect(jsonPath("$[0].rightChoice").doesNotExist())
                .andExpect(jsonPath("$[0].right_choice").doesNotExist());
    }

    @Test
    void submitScoresCorrectAnswer() throws Exception {
        Quiz quiz = new Quiz();
        quiz.setId(7);
        when(quizService.getActiveQuiz()).thenReturn(quiz);
        when(quizService.getQuestionsByQuizId(anyInt())).thenReturn(List.of(question('b')));

        mockMvc.perform(post("/quizzes/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"questionId\":1,\"selectedAnswer\":\"b\"}]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correctAnswers").value(1))
                .andExpect(jsonPath("$.totalQuestions").value(1));
    }

    @Test
    void submitWithMissingAnswerKeyDoesNotCrashOrScore() throws Exception {
        Quiz quiz = new Quiz();
        quiz.setId(7);
        when(quizService.getActiveQuiz()).thenReturn(quiz);
        when(quizService.getQuestionsByQuizId(anyInt())).thenReturn(List.of(question(null)));

        mockMvc.perform(post("/quizzes/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"questionId\":1,\"selectedAnswer\":\"a\"}]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correctAnswers").value(0))
                .andExpect(content().string(containsString("Quiz results calculated")));
    }
}
