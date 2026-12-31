package com.platform.platform.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Uploaded media is served by MediaController, not by a static resource
 * handler: a static handler would hand out every file under uploads/ to anyone
 * who knows its name, which is exactly what paid course media must not do.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {
}
