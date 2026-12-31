package com.platform.platform.Services;

import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Stores an upload under a name we generate ourselves.
 *
 * The client's filename is never used as a path: only its extension is kept,
 * and only if that extension is on a whitelist. This closes both the
 * "../" traversal and the "upload a .jsp/.html and get it served from our
 * origin" problems.
 */
public final class FileUploadUtil {

    public static final Set<String> VIDEO_EXTENSIONS =
            Set.of("mp4", "webm", "mov", "m4v", "avi", "mkv");

    public static final Set<String> IMAGE_EXTENSIONS =
            Set.of("jpg", "jpeg", "png", "gif", "webp", "bmp");

    public static final Set<String> DOCUMENT_EXTENSIONS =
            Set.of("pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "csv", "zip");

    public static final Set<String> ALL_EXTENSIONS = union();

    /**
     * Content types that would let an upload run script in our origin.
     * Browsers trust the Content-Type the client declares, so refuse these
     * outright even when the extension looks harmless.
     */
    private static final Set<String> DENIED_CONTENT_TYPES = Set.of(
            "text/html", "application/xhtml+xml", "image/svg+xml",
            "application/javascript", "text/javascript", "application/x-javascript");

    private FileUploadUtil() {
    }

    private static Set<String> union() {
        java.util.HashSet<String> all = new java.util.HashSet<>();
        all.addAll(VIDEO_EXTENSIONS);
        all.addAll(IMAGE_EXTENSIONS);
        all.addAll(DOCUMENT_EXTENSIONS);
        return Set.copyOf(all);
    }

    public static String saveFile(String uploadDir, MultipartFile file) throws IOException {
        return saveFile(uploadDir, file, ALL_EXTENSIONS);
    }

    public static String saveFile(String uploadDir, MultipartFile file, Set<String> allowedExtensions)
            throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Empty upload");
        }

        String contentType = file.getContentType();
        if (contentType != null
                && DENIED_CONTENT_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("File type not allowed: " + contentType);
        }

        String extension = extensionOf(file.getOriginalFilename());
        if (extension == null || !allowedExtensions.contains(extension)) {
            throw new IllegalArgumentException(
                    "File type not allowed. Allowed: " + String.join(", ", allowedExtensions));
        }

        Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
        if (!Files.exists(root)) {
            Files.createDirectories(root);
        }

        // Name comes from us, never from the client.
        String fileName = UUID.randomUUID().toString() + "." + extension;
        Path target = root.resolve(fileName).normalize();

        if (!target.startsWith(root)) {
            throw new IllegalArgumentException("Invalid upload path");
        }

        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        return fileName;
    }

    /** Lower-case extension of the client filename, or null when there is none. */
    private static String extensionOf(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return null;
        }
        // Strip any directory part the client sent (IE sends full paths).
        String name = Paths.get(originalFilename.replace('\\', '/')).getFileName().toString();
        int dot = name.lastIndexOf('.');
        if (dot < 0 || dot == name.length() - 1) {
            return null;
        }
        String extension = name.substring(dot + 1).toLowerCase(Locale.ROOT);
        return extension.matches("[a-z0-9]{1,8}") ? extension : null;
    }
}
