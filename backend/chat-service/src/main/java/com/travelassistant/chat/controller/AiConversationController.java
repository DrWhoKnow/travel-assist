package com.travelassistant.chat.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import com.travelassistant.chat.dto.ApiResponse;
import com.travelassistant.chat.dto.request.AppendAiMessageRequest;
import com.travelassistant.chat.dto.request.CreateAiConversationRequest;
import com.travelassistant.chat.dto.response.AiConversationDetailResponse;
import com.travelassistant.chat.dto.response.AiConversationSummaryResponse;
import com.travelassistant.chat.service.AiConversationService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Lịch sử trò chuyện với trợ lý AI — lưu trữ, xem lại và tiếp tục theo từng tài khoản. */
@RestController
@RequiredArgsConstructor
@RequestMapping("ai-conversations")
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AiConversationController {
    AiConversationService aiConversationService;

    @GetMapping
    ApiResponse<List<AiConversationSummaryResponse>> myConversations() {
        return ApiResponse.<List<AiConversationSummaryResponse>>builder()
                .result(aiConversationService.myConversations())
                .build();
    }

    @GetMapping("/{conversationId}")
    ApiResponse<AiConversationDetailResponse> getConversation(@PathVariable String conversationId) {
        return ApiResponse.<AiConversationDetailResponse>builder()
                .result(aiConversationService.get(conversationId))
                .build();
    }

    @PostMapping
    ApiResponse<AiConversationDetailResponse> createConversation(
            @RequestBody @Valid CreateAiConversationRequest request) {
        return ApiResponse.<AiConversationDetailResponse>builder()
                .result(aiConversationService.create(request))
                .build();
    }

    @PostMapping("/{conversationId}/messages")
    ApiResponse<AiConversationDetailResponse> appendMessage(
            @PathVariable String conversationId, @RequestBody @Valid AppendAiMessageRequest request) {
        return ApiResponse.<AiConversationDetailResponse>builder()
                .result(aiConversationService.appendMessage(conversationId, request))
                .build();
    }
}
