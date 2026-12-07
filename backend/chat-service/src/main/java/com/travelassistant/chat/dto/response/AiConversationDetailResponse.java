package com.travelassistant.chat.dto.response;

import java.time.Instant;
import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiConversationDetailResponse {
    String id;
    String title;
    List<AiMessageResponse> messages;
    Instant createdDate;
    Instant modifiedDate;
}
