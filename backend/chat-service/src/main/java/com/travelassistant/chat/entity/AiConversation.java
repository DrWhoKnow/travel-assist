package com.travelassistant.chat.entity;

import java.time.Instant;
import java.util.List;

import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.MongoId;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

/**
 * Một cuộc trò chuyện đã lưu của người dùng với trợ lý AI. Mỗi tài khoản tối đa 20 cuộc trò
 * chuyện (xem AiConversationService) — khi vượt quá, cuộc trò chuyện cũ nhất (modifiedDate nhỏ
 * nhất) bị xóa để nhường chỗ cho cuộc trò chuyện mới.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "ai_conversation")
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiConversation {
    @MongoId
    String id;

    // Chủ sở hữu cuộc trò chuyện — đảm bảo lịch sử tách riêng theo từng tài khoản
    @Indexed
    String userId;

    String title;

    List<AiChatMessage> messages;

    Instant createdDate;

    @Indexed
    Instant modifiedDate;
}
