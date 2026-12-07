package com.travelassistant.search.service;

import com.travelassistant.search.dto.request.RatingRequest;
import com.travelassistant.search.dto.response.GuideRatingAverageResponse;
import com.travelassistant.search.dto.response.GuideRatingResponse;
import com.travelassistant.search.entity.GuideRating;
import com.travelassistant.search.exception.AppException;
import com.travelassistant.search.exception.ErrorCode;
import com.travelassistant.search.repository.GuideRatingRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class GuideRatingService {
    GuideRatingRepository guideRatingRepository;

    public GuideRatingResponse rate(String guideKey, RatingRequest request) {
        String userId = currentUserId();

        GuideRating guideRating = guideRatingRepository
                .findByGuideKeyAndUserId(guideKey, userId)
                .orElseGet(() -> GuideRating.builder()
                        .guideKey(guideKey)
                        .userId(userId)
                        .createdDate(Instant.now())
                        .build());

        guideRating.setStars(request.getStars());
        guideRating.setComment(request.getComment());
        guideRating.setModifiedDate(Instant.now());
        guideRatingRepository.save(guideRating);

        return toResponse(guideRating);
    }

    public List<GuideRatingResponse> getRatings(String guideKey) {
        return guideRatingRepository.findByGuideKey(guideKey).stream()
                .sorted(Comparator.comparing(GuideRating::getCreatedDate).reversed())
                .map(this::toResponse)
                .toList();
    }

    public Integer getMyRating(String guideKey) {
        String userId = currentUserIdOrNull();
        if (userId == null) return null;
        return guideRatingRepository
                .findByGuideKeyAndUserId(guideKey, userId)
                .map(GuideRating::getStars)
                .orElse(null);
    }

    // Điểm trung bình cho mọi guideKey đang có đánh giá, dùng để hiển thị badge rating trên
    // trang /destinations (danh sách tỉnh + địa danh nổi bật) mà không cần gọi riêng từng khoá.
    public List<GuideRatingAverageResponse> getAllAverages() {
        return guideRatingRepository.findAll().stream()
                .collect(Collectors.groupingBy(GuideRating::getGuideKey))
                .entrySet().stream()
                .map(entry -> {
                    List<GuideRating> ratings = entry.getValue();
                    double average = ratings.stream().mapToInt(GuideRating::getStars).average().orElse(0.0);
                    return GuideRatingAverageResponse.builder()
                            .guideKey(entry.getKey())
                            .averageRating(Math.round(average * 10) / 10.0)
                            .ratingCount(ratings.size())
                            .build();
                })
                .toList();
    }

    public void deleteRating(String ratingId) {
        String actorId = currentUserId();
        GuideRating guideRating = guideRatingRepository.findById(ratingId)
                .orElseThrow(() -> new AppException(ErrorCode.RATING_NOT_EXISTED));

        boolean isOwner = actorId.equals(guideRating.getUserId());
        if (!isOwner && !hasRole("ADMIN")) throw new AppException(ErrorCode.UNAUTHORIZED);

        guideRatingRepository.deleteById(ratingId);
    }

    private boolean hasRole(String role) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) return false;
        return authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }

    private GuideRatingResponse toResponse(GuideRating guideRating) {
        return GuideRatingResponse.builder()
                .id(guideRating.getId())
                .userId(guideRating.getUserId())
                .stars(guideRating.getStars())
                .comment(guideRating.getComment())
                .createdDate(guideRating.getCreatedDate())
                .build();
    }

    private String currentUserId() {
        String userId = currentUserIdOrNull();
        if (userId == null) throw new AppException(ErrorCode.UNAUTHENTICATED);
        return userId;
    }

    private String currentUserIdOrNull() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) return null;
        if ("anonymousUser".equals(authentication.getPrincipal())) return null;
        return authentication.getName();
    }
}
