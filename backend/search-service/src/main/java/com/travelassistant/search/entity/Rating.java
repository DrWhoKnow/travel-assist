package com.travelassistant.search.entity;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.FieldDefaults;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.MongoId;

import java.time.Instant;

@Getter
@Setter
@Builder
@Document(value = "rating")
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Rating {
    @MongoId
    String id;
    String destinationId;
    String userId;
    int stars;
    String comment;
    Instant createdDate;
    Instant modifiedDate;

    String replyComment;
    String repliedByUserId;
    Instant repliedAt;
}
