package com.travelassistant.search.dto.response;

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
public class DestinationResponse {
    String id;
    String name;
    String province;
    String tag;
    String iconKey;
    String article;
    String address;
    String imageUrl;
    String ownerUserId;
    double averageRating;
    int ratingCount;
    int rank;
    Integer myRating;
}
