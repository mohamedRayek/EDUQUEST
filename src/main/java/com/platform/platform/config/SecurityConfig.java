package com.platform.platform.config;

import com.platform.platform.Services.CustomUserDetailsService;
import com.platform.platform.Services.TokenBlacklistService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthEntryPoint authEntryPoint;
    private final CustomUserDetailsService userDetailsService;
    private final JwtGenerator jwtGenerator;
    private final TokenBlacklistService tokenBlacklistService;

    public SecurityConfig(JwtAuthEntryPoint authEntryPoint,
                          CustomUserDetailsService userDetailsService,
                          JwtGenerator jwtGenerator,
                          TokenBlacklistService tokenBlacklistService) {
        this.authEntryPoint = authEntryPoint;
        this.userDetailsService = userDetailsService;
        this.jwtGenerator = jwtGenerator;
        this.tokenBlacklistService = tokenBlacklistService;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .headers(headers -> headers
                        // 'unsafe-inline' is what Swagger UI needs; API responses are JSON
                        // and are not affected by CSP.
                        .contentSecurityPolicy(csp -> csp
                                .policyDirectives("default-src 'self'; "
                                        + "script-src 'self' 'unsafe-inline'; "
                                        + "style-src 'self' 'unsafe-inline'; "
                                        + "img-src 'self' data:")
                        )
                )
                .cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(authEntryPoint)
                )
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .authorizeHttpRequests(auth -> auth
                        // ---- public ----
                        .requestMatchers("/error").permitAll()
                        .requestMatchers("/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**",
                                "/swagger-resources/**",
                                "/webjars/**",
                                "/favicon.ico").permitAll()

                        // Login and registration must be reachable without a token,
                        // otherwise nobody can ever get one.
                        .requestMatchers(HttpMethod.POST, "/auth/login").permitAll()
                        .requestMatchers("/auth/register/**").permitAll()

                        // Stripe calls this; it has no JWT. It is authenticated by
                        // signature verification inside the controller.
                        .requestMatchers(HttpMethod.POST, "/payments/webhook").permitAll()

                        // Uploaded media, so <img>/<video> tags work without headers.
                        .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()

                        // ---- role areas ----
                        .requestMatchers("/admin/**").hasRole("ADMIN")
                        .requestMatchers("/teacher/**").hasRole("TEACHER")
                        .requestMatchers("/student/**").hasRole("STUDENT")

                        // ---- quizzes ----
                        // Submitting answers is a student action.
                        .requestMatchers(HttpMethod.POST, "/quizzes/submit")
                                .hasAnyRole("STUDENT", "TEACHER", "ADMIN")
                        // Reading a quiz is fine for a logged-in student (the answer key
                        // is stripped by the controller).
                        .requestMatchers(HttpMethod.GET, "/quizzes/**")
                                .hasAnyRole("STUDENT", "TEACHER", "ADMIN")
                        // Everything else under /quizzes is authoring: teachers and admins only.
                        .requestMatchers("/quizzes/**").hasAnyRole("TEACHER", "ADMIN")
                        .requestMatchers("/questions/**").hasAnyRole("STUDENT", "TEACHER", "ADMIN")
                        .requestMatchers("/question-banks/**").hasAnyRole("STUDENT", "TEACHER", "ADMIN")

                        // ---- courses ----
                        // Rating is the one course write a student performs.
                        .requestMatchers(HttpMethod.POST, "/courses/ratings/*/rate").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/courses/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/courses/**").hasAnyRole("ADMIN", "TEACHER")
                        .requestMatchers(HttpMethod.PUT, "/courses/**").hasAnyRole("ADMIN", "TEACHER")
                        .requestMatchers(HttpMethod.PATCH, "/courses/**").hasAnyRole("ADMIN", "TEACHER")
                        .requestMatchers(HttpMethod.DELETE, "/courses/**").hasAnyRole("ADMIN", "TEACHER")

                        // ---- payments ----
                        .requestMatchers("/payments/**").hasAnyRole("STUDENT", "ADMIN", "TEACHER")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter(), UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins}") String allowedOrigins) {

        CorsConfiguration configuration = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization", "Content-Disposition"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(jwtGenerator, userDetailsService, tokenBlacklistService);
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * NOTE: do not declare a CompromisedPasswordChecker bean here. Spring
     * Security wires one into the DaoAuthenticationProvider automatically, which
     * makes every login call haveibeenpwned.com and throws
     * CompromisedPasswordException (a 500) for any password that appears in that
     * database. Password strength is enforced at registration by
     * StrongPasswordPolicy instead.
     */
    @Bean
    public StrongPasswordPolicy strongPasswordPolicy() {
        return new StrongPasswordPolicy();
    }
}
