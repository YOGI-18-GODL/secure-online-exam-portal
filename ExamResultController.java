
package com.exam.secureonlineexamination.controller;

import com.exam.secureonlineexamination.service.ExamResultService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/exam-results")
public class ExamResultController {

    private final ExamResultService resultService;

    public ExamResultController(ExamResultService resultService) {
        this.resultService = resultService;
    }

    public static class SubmissionRequest {

        @NotBlank
        @Size(max = 50)
        private String studentId;

        private Map<Integer, Integer> answers;

        private String reason;

        public String getStudentId() { return studentId; }
        public void setStudentId(String studentId) {
            this.studentId = studentId;
        }

        public Map<Integer, Integer> getAnswers() { return answers; }
        public void setAnswers(Map<Integer, Integer> answers) {
            this.answers = answers;
        }

        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
    }

    @PostMapping
    public ResponseEntity<ExamResultService.ResultResponse> submit(
            @Valid @RequestBody SubmissionRequest request) {

        return ResponseEntity.ok(
                resultService.submit(
                        request.getStudentId(),
                        request.getAnswers(),
                        request.getReason()
                )
        );
    }
}
