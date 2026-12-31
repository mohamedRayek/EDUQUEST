package com.platform.platform.controller;

import com.platform.platform.Services.MediaSigner;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.File;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.concurrent.TimeUnit;

/**
 * Serves uploaded media.
 *
 * Images (course covers, avatars) stay public so a card can show them. Every
 * other file - lecture videos, course documents - needs a signature, which is
 * only handed out by GET /courses/{id} to the owner, an admin or an enrolled
 * student. That is what stops a paid course from being downloadable by anyone
 * who knows its path.
 */
@RestController
public class MediaController {

    private final MediaSigner signer;

    @Value("${file.upload-dir}")
    private String uploadDir;

    public MediaController(MediaSigner signer) {
        this.signer = signer;
    }

    @GetMapping("/uploads/**")
    public ResponseEntity<Resource> serve(HttpServletRequest request,
                                          @RequestParam(required = false) Long e,
                                          @RequestParam(required = false) String s) {
        String path = request.getRequestURI();
        String name = path.substring(path.indexOf("/uploads/") + "/uploads/".length());
        if (name.isBlank() || name.contains("..") || name.contains("/") || name.contains("\\")) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }

        boolean isImage = signer.isImage(name);
        if (!isImage && !signer.verify(name, e, s)) {
            // Not an image and no valid signature: this is paid content.
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
        File file = root.resolve(name).normalize().toFile();
        if (!file.getAbsolutePath().startsWith(root.toString()) || !file.isFile()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }

        MediaType type = isImage ? MediaType.parseMediaType(imageType(name)) : MediaType.APPLICATION_OCTET_STREAM;
        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(isImage
                        ? CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic()
                        : CacheControl.noStore())
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .body(new FileSystemResource(file));
    }

    private String imageType(String name) {
        String lower = name.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        return "image/jpeg";
    }
}
