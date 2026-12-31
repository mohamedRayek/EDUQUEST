package com.platform.platform.entity.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * What a caller may actually set when registering a teacher.
 * role, cardNumber and rate are not part of it: the server owns those.
 */
@Data
public class TeacherRegistrationRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 255)
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Email is not valid")
    @Size(max = 255)
    private String email;

    @NotBlank(message = "Password is required")
    private String password;

    @Size(max = 255)
    private String phone;

    @Size(max = 255)
    private String subject;

    @Size(max = 1000)
    private String bio;
}
