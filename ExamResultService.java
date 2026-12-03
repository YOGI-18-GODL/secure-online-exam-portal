
package com.exam.secureonlineexamination.service;

import com.exam.secureonlineexamination.entity.ExamResult;
import com.exam.secureonlineexamination.repository.ExamResultRepository;
import com.exam.secureonlineexamination.repository.StudentRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
public class ExamResultService {

    private static final int[] ANSWER_KEY =
            {1, 2, 0, 0, 2, 0, 1, 2, 1, 0};

    private final ExamResultRepository resultRepository;
    private final StudentRepository studentRepository;
    private final ObjectMapper objectMapper;

    public ExamResultService(
            ExamResultRepository resultRepository,
            StudentRepository studentRepository,
            ObjectMapper objectMapper) {
        this.resultRepository = resultRepository;
        this.studentRepository = studentRepository;
        this.objectMapper = objectMapper;
    }

    public record ResultResponse(
            Long id,
            String studentId,
            int score,
            int total,
            int attempted,
            String reason,
            String submittedAt) {
    }

    @Transactional
    public ResultResponse submit(
            String studentId,
            Map<Integer, Integer> answers,
            String reason) {

        if (studentId == null || studentId.isBlank()) {
            throw new IllegalArgumentException("Student ID is required.");
        }

        if (answers == null) {
            answers = Map.of();
        }

        if (answers.size() > ANSWER_KEY.length) {
            throw new IllegalArgumentException("Too many answers submitted.");
        }

        Map<Integer, Integer> validAnswers = new HashMap<>();

        for (Map.Entry<Integer, Integer> entry : answers.entrySet()) {
            Integer question = entry.getKey();
            Integer answer = entry.getValue();

            if (question == null || question < 0
                    || question >= ANSWER_KEY.length
                    || answer == null || answer < 0 || answer > 3) {
                throw new IllegalArgumentException("Invalid answer submitted.");
            }

            validAnswers.put(question, answer);
        }

        if (!studentRepository.findByStudentId(studentId).isPresent()) {
            throw new IllegalArgumentException(
                    "Student not found. Please log in again.");
        }

        int score = 0;

        for (Map.Entry<Integer, Integer> entry : validAnswers.entrySet()) {
            if (ANSWER_KEY[entry.getKey()] == entry.getValue()) {
                score++;
            }
        }

        String safeReason = "time_up".equals(reason) ? "time_up" : "manual";

        final String answersJson;
        try {
            answersJson = objectMapper.writeValueAsString(validAnswers);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not save submitted answers.", e);
        }

        ExamResult result = new ExamResult();
        result.setStudentId(studentId);
        result.setScore(score);
        result.setTotal(ANSWER_KEY.length);
        result.setAttempted(validAnswers.size());
        result.setReason(safeReason);
        result.setAnswersJson(answersJson);
        result.setSubmittedAt(LocalDateTime.now());

        ExamResult saved = resultRepository.save(result);

        return new ResultResponse(
                saved.getId(),
                saved.getStudentId(),
                saved.getScore(),
                saved.getTotal(),
                saved.getAttempted(),
                saved.getReason(),
                saved.getSubmittedAt().toString());
    }
}
