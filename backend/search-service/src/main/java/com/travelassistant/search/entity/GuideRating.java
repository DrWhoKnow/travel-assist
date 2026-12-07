package com.travelassistant.search.entity;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.FieldDefaults;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.MongoId;

import java.time.Instant;

// Đánh giá/bình luận cho các trang tỉnh/điểm nổi bật tĩnh (nguồn Post_34_Tinh_Thanh_Viet_Nam),
// tách riêng khỏi Rating/Destination vì các trang này không có bản ghi destination trong DB.
// guideKey nhận dạng trang, ví dụ "province:Bắc Ninh" hoặc "spot:Lào Cai/SaPa".
@Getter
@Setter
@Builder
@Document(value = "guide_rating")
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GuideRating {
    @MongoId
    String id;
    String guideKey;
    String userId;
    int stars;
    String comment;
    Instant createdDate;
    Instant modifiedDate;
}
