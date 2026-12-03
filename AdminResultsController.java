
package com.exam.secureonlineexamination.controller;

import com.exam.secureonlineexamination.entity.ExamResult;
import com.exam.secureonlineexamination.repository.ExamResultRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/exam-results")
public class








AdminResultsController {

    private final ExamResultRepository examResultRepository;

    public AdminResultsController(
            ExamResultRepository examResultRepository) {
        this.examResultRepository = examResultRepository;
    }

    @GetMapping
    public List<ExamResult> getAllResults() {
        return examResultRepository
                .findAllByOrderBySubmittedAtDesc();
    }
}
