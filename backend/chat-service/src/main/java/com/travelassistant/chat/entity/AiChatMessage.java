package com.travelassistant.chat.entity;

import java.time.Instant;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

/** Một lượt tin nhắn trong cuộc trò chuyện với trợ lý AI (nhúng trong AiConversation). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiChatMessage {
    String role; // "user" hoặc "model"
    String text;
    Instant createdDate;
}
