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
@Document(value = "destination")
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Destination {
    @MongoId
    String id;
    String name;
    String province;
    String tag;
    String iconKey;
    String article;
    String address;
    String imageUrl;
    String ownerUserId;

    @Builder.Default
    double averageRating = 0.0;

    @Builder.Default
    int ratingCount = 0;

    Instant createdDate;
}
