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
public class ProvinceRankingResponse {
    int rank;
    String province;
    Double averageRating;
    int ratedDestinationCount;
    int totalDestinationCount;
    // Ảnh đại diện của tỉnh — chọn ngẫu nhiên từ 1 địa danh thuộc tỉnh, random lại mỗi lần gọi API
    String imageUrl;
}
