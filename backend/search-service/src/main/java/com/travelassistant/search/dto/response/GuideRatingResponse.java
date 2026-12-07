package com.travelassistant.search.dto.response;

import java.time.Instant;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GuideRatingResponse {
    String id;
    String userId;
    int stars;
    String comment;
    Instant createdDate;
}
