package com.platform.platform.controller;

import com.platform.platform.Services.MessageService;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.dto.ContactDTO;
import com.platform.platform.entity.dto.MessageDTO;
import com.platform.platform.entity.dto.SendMessageRequest;
import com.platform.platform.entity.dto.ThreadDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Messaging for the two signed-in roles.
 *
 * The caller never names itself: identity comes from the JWT, so a user cannot
 * post as somebody else by editing a request body.
 */
@RestController
@RequestMapping("/messages")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping("/contacts")
    public ResponseEntity<List<ContactDTO>> contacts(Authentication auth) {
        return ResponseEntity.ok(messageService.contacts(userId(auth), role(auth)));
    }

    @GetMapping("/threads")
    public ResponseEntity<List<ThreadDTO>> threads(Authentication auth) {
        return ResponseEntity.ok(messageService.threads(userId(auth), role(auth)));
    }

    @GetMapping("/threads/{role}/{userId}")
    public ResponseEntity<List<MessageDTO>> conversation(@PathVariable String role,
                                                         @PathVariable Integer userId,
                                                         Authentication auth) {
        return ResponseEntity.ok(messageService.conversation(userId(auth), role(auth), role, userId));
    }

    @PostMapping
    public ResponseEntity<MessageDTO> send(@Valid @RequestBody SendMessageRequest request, Authentication auth) {
        MessageDTO saved = messageService.send(userId(auth), role(auth), request);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @GetMapping("/unread")
    public ResponseEntity<Map<String, Long>> unread(Authentication auth) {
        return ResponseEntity.ok(Map.of("count", messageService.unread(userId(auth), role(auth))));
    }

    private Integer userId(Authentication auth) {
        return ((CustomUserDetails) auth.getPrincipal()).getUserId();
    }

    private String role(Authentication auth) {
        return ((CustomUserDetails) auth.getPrincipal()).getUserRole();
    }
}
