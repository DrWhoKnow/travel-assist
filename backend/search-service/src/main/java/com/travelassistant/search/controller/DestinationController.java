package com.travelassistant.search.controller;

import com.travelassistant.search.dto.ApiResponse;
import com.travelassistant.search.dto.request.AssignOwnerRequest;
import com.travelassistant.search.dto.request.RatingRequest;
import com.travelassistant.search.dto.request.ReplyRequest;
import com.travelassistant.search.dto.response.DestinationResponse;
import com.travelassistant.search.dto.response.ProvinceRankingResponse;
import com.travelassistant.search.dto.response.RatingResponse;
import com.travelassistant.search.service.DestinationService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class DestinationController {
    DestinationService destinationService;

    @GetMapping("/provinces")
    ApiResponse<List<ProvinceRankingResponse>> getProvinceRanking() {
        return ApiResponse.<List<ProvinceRankingResponse>>builder()
                .result(destinationService.getProvinceRanking())
                .build();
    }

    @GetMapping("/destinations")
    ApiResponse<List<DestinationResponse>> getRanking(
            @RequestParam(required = false) String province,
            @RequestParam(required = false, defaultValue = "rating") String sortBy,
            @RequestParam(required = false) String type) {
        return ApiResponse.<List<DestinationResponse>>builder()
                .result(destinationService.getRanking(province, sortBy, type))
                .build();
    }

    @GetMapping("/destinations/mine")
    ApiResponse<List<DestinationResponse>> getMine() {
        return ApiResponse.<List<DestinationResponse>>builder()
                .result(destinationService.getMine())
                .build();
    }

    @PatchMapping("/destinations/{destinationId}/owner")
    ApiResponse<DestinationResponse> assignOwner(
            @PathVariable String destinationId, @RequestBody AssignOwnerRequest request) {
        return ApiResponse.<DestinationResponse>builder()
                .result(destinationService.assignOwner(destinationId, request))
                .build();
    }

    @GetMapping("/destinations/{destinationId}")
    ApiResponse<DestinationResponse> getDestination(@PathVariable String destinationId) {
        return ApiResponse.<DestinationResponse>builder()
                .result(destinationService.getDestination(destinationId))
                .build();
    }

    @PostMapping("/destinations/{destinationId}/ratings")
    ApiResponse<DestinationResponse> rate(
            @PathVariable String destinationId, @RequestBody @Valid RatingRequest request) {
        return ApiResponse.<DestinationResponse>builder()
                .result(destinationService.rate(destinationId, request))
                .build();
    }

    @GetMapping("/destinations/{destinationId}/ratings/me")
    ApiResponse<Integer> getMyRating(@PathVariable String destinationId) {
        return ApiResponse.<Integer>builder()
                .result(destinationService.getMyRating(destinationId))
                .build();
    }

    @GetMapping("/destinations/{destinationId}/ratings")
    ApiResponse<List<RatingResponse>> getRatings(@PathVariable String destinationId) {
        return ApiResponse.<List<RatingResponse>>builder()
                .result(destinationService.getRatings(destinationId))
                .build();
    }

    @PostMapping("/destinations/{destinationId}/ratings/{ratingId}/reply")
    ApiResponse<RatingResponse> reply(
            @PathVariable String destinationId,
            @PathVariable String ratingId,
            @RequestBody ReplyRequest request) {
        return ApiResponse.<RatingResponse>builder()
                .result(destinationService.reply(destinationId, ratingId, request))
                .build();
    }

    @DeleteMapping("/destinations/{destinationId}/ratings/{ratingId}")
    ApiResponse<Void> deleteRating(@PathVariable String destinationId, @PathVariable String ratingId) {
        destinationService.deleteRating(destinationId, ratingId);
        return ApiResponse.<Void>builder().build();
    }
}
