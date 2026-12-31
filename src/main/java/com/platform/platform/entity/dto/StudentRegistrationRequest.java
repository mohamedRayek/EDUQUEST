package com.platform.platform.entity.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * What a caller may actually set when registering a student.
 * role, cardNumber and id are not part of it: the server owns those.
 */
@Data
public class StudentRegistrationRequest {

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

    @Min(value = 1, message = "Level must be between 1 and 12")
    @Max(value = 12, message = "Level must be between 1 and 12")
    private Integer level;
}
