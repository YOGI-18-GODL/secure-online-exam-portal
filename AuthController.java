
package com.exam.secureonlineexamination.controller;

import com.exam.secureonlineexamination.entity.Student;
import com.exam.secureonlineexamination.service.StudentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final StudentService studentService;

    public AuthController(StudentService studentService) {
        this.studentService = studentService;
    }

    public static class LoginRequest {

        @NotBlank(message = "Student ID is required")
        @Size(max = 50, message = "Student ID must be at most 50 characters")
        private String studentId;

        @NotBlank(message = "Full name is required")
        @Size(max = 100, message = "Name must be at most 100 characters")
        private String fullName;

        public String getStudentId() {
            return studentId;
        }

        public void setStudentId(String studentId) {
            this.studentId = studentId;
        }

        public String getFullName() {
            return fullName;
        }

        public void setFullName(String fullName) {
            this.fullName = fullName;
        }
    }

    @PostMapping("/login")
    public ResponseEntity<Student> login(
            @Valid @RequestBody LoginRequest request) {

        Student student = studentService.loginOrRegister(
                request.getStudentId().trim(),
                request.getFullName().trim()
        );

        return ResponseEntity.ok(student);
    }
}
