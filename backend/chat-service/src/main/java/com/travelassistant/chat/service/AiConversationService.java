package com.travelassistant.chat.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.travelassistant.chat.dto.request.AppendAiMessageRequest;
import com.travelassistant.chat.dto.request.CreateAiConversationRequest;
import com.travelassistant.chat.dto.response.AiConversationDetailResponse;
import com.travelassistant.chat.dto.response.AiConversationSummaryResponse;
import com.travelassistant.chat.dto.response.AiMessageResponse;
import com.travelassistant.chat.entity.AiChatMessage;
import com.travelassistant.chat.entity.AiConversation;
import com.travelassistant.chat.exception.AppException;
import com.travelassistant.chat.exception.ErrorCode;
import com.travelassistant.chat.repository.AiConversationRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Quản lý lịch sử trò chuyện với trợ lý AI, tách biệt theo từng tài khoản.
 * Mỗi người dùng chỉ giữ tối đa MAX_CONVERSATIONS_PER_USER cuộc trò chuyện gần nhất — khi tạo
 * cuộc trò chuyện mới mà đã đạt giới hạn, cuộc trò chuyện cũ nhất (ít cập nhật nhất) bị xóa.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AiConversationService {
    private static final int MAX_CONVERSATIONS_PER_USER = 20;
    private static final int TITLE_MAX_LENGTH = 60;

    AiConversationRepository aiConversationRepository;

    public List<AiConversationSummaryResponse> myConversations() {
        String userId = currentUserId();
        return aiConversationRepository.findByUserIdOrderByModifiedDateDesc(userId).stream()
                .map(this::toSummaryResponse)
                .toList();
    }

    public AiConversationDetailResponse get(String conversationId) {
        AiConversation conversation = findOwnedOrThrow(conversationId);
        return toDetailResponse(conversation);
    }

    public AiConversationDetailResponse create(CreateAiConversationRequest request) {
        String userId = currentUserId();

        // Nếu đã đạt giới hạn, xóa cuộc trò chuyện cũ nhất để nhường chỗ cho cuộc mới
        if (aiConversationRepository.countByUserId(userId) >= MAX_CONVERSATIONS_PER_USER) {
            aiConversationRepository
                    .findFirstByUserIdOrderByModifiedDateAsc(userId)
                    .ifPresent(oldest -> aiConversationRepository.deleteById(oldest.getId()));
        }

        Instant now = Instant.now();
        List<AiChatMessage> messages = new ArrayList<>();
        messages.add(AiChatMessage.builder()
                .role("user")
                .text(request.getMessage())
                .createdDate(now)
                .build());

        AiConversation conversation = AiConversation.builder()
                .userId(userId)
                .title(buildTitle(request.getMessage()))
                .messages(messages)
                .createdDate(now)
                .modifiedDate(now)
                .build();

        return toDetailResponse(aiConversationRepository.save(conversation));
    }

    public AiConversationDetailResponse appendMessage(String conversationId, AppendAiMessageRequest request) {
        AiConversation conversation = findOwnedOrThrow(conversationId);

        conversation
                .getMessages()
                .add(AiChatMessage.builder()
                        .role(request.getRole())
                        .text(request.getText())
                        .createdDate(Instant.now())
                        .build());
        conversation.setModifiedDate(Instant.now());

        return toDetailResponse(aiConversationRepository.save(conversation));
    }

    private AiConversation findOwnedOrThrow(String conversationId) {
        AiConversation conversation = aiConversationRepository
                .findById(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.CONVERSATION_NOT_FOUND));

        if (!conversation.getUserId().equals(currentUserId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        return conversation;
    }

    private String buildTitle(String firstMessage) {
        String trimmed = firstMessage.trim();
        return trimmed.length() <= TITLE_MAX_LENGTH ? trimmed : trimmed.substring(0, TITLE_MAX_LENGTH) + "...";
    }

    private AiConversationSummaryResponse toSummaryResponse(AiConversation conversation) {
        List<AiChatMessage> messages = conversation.getMessages();
        String snippet =
                messages.isEmpty() ? "" : messages.get(messages.size() - 1).getText();

        return AiConversationSummaryResponse.builder()
                .id(conversation.getId())
                .title(conversation.getTitle())
                .lastMessageSnippet(snippet)
                .createdDate(conversation.getCreatedDate())
                .modifiedDate(conversation.getModifiedDate())
                .build();
    }

    private AiConversationDetailResponse toDetailResponse(AiConversation conversation) {
        List<AiMessageResponse> messages = conversation.getMessages().stream()
                .map(m -> AiMessageResponse.builder()
                        .role(m.getRole())
                        .text(m.getText())
                        .createdDate(m.getCreatedDate())
                        .build())
                .toList();

        return AiConversationDetailResponse.builder()
                .id(conversation.getId())
                .title(conversation.getTitle())
                .messages(messages)
                .createdDate(conversation.getCreatedDate())
                .modifiedDate(conversation.getModifiedDate())
                .build();
    }

    private String currentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}
