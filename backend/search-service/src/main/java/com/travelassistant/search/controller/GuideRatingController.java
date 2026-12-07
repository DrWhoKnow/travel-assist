package com.travelassistant.search.controller;

import com.travelassistant.search.dto.ApiResponse;
import com.travelassistant.search.dto.request.RatingRequest;
import com.travelassistant.search.dto.response.GuideRatingAverageResponse;
import com.travelassistant.search.dto.response.GuideRatingResponse;
import com.travelassistant.search.service.GuideRatingService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Đánh giá/bình luận cho các trang tỉnh/điểm nổi bật tĩnh (province guide & spotlight guide),
// tách riêng khỏi /destinations vì các trang này không gắn với bản ghi destination nào trong DB.
@RestController
@RequestMapping("/guide-ratings")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class GuideRatingController {
    GuideRatingService guideRatingService;

    @PostMapping
    ApiResponse<GuideRatingResponse> rate(
            @RequestParam String key, @RequestBody @Valid RatingRequest request) {
        return ApiResponse.<GuideRatingResponse>builder()
                .result(guideRatingService.rate(key, request))
                .build();
    }

    @GetMapping
    ApiResponse<List<GuideRatingResponse>> getRatings(@RequestParam String key) {
        return ApiResponse.<List<GuideRatingResponse>>builder()
                .result(guideRatingService.getRatings(key))
                .build();
    }

    @GetMapping("/averages")
    ApiResponse<List<GuideRatingAverageResponse>> getAllAverages() {
        return ApiResponse.<List<GuideRatingAverageResponse>>builder()
                .result(guideRatingService.getAllAverages())
                .build();
    }

    @GetMapping("/me")
    ApiResponse<Integer> getMyRating(@RequestParam String key) {
        return ApiResponse.<Integer>builder()
                .result(guideRatingService.getMyRating(key))
                .build();
    }

    @DeleteMapping("/{ratingId}")
    ApiResponse<Void> deleteRating(@PathVariable String ratingId) {
        guideRatingService.deleteRating(ratingId);
        return ApiResponse.<Void>builder().build();
    }
}
