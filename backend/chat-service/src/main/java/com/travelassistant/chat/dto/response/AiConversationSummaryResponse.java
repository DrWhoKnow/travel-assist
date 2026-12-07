package com.travelassistant.chat.dto.response;

import java.time.Instant;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Thông tin tóm tắt 1 cuộc trò chuyện, dùng để hiển thị danh sách lịch sử trò chuyện. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiConversationSummaryResponse {
    String id;
    String title;
    String lastMessageSnippet;
    Instant createdDate;
    Instant modifiedDate;
}
