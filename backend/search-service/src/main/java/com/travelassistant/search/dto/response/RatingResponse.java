package com.travelassistant.search.dto.response;

import java.time.Instant;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RatingResponse {
    String id;
    String userId;
    int stars;
    String comment;
    Instant createdDate;
    String replyComment;
    String repliedByUserId;
    Instant repliedAt;
}
