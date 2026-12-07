package com.travelassistant.search.service;

import com.travelassistant.search.dto.request.AssignOwnerRequest;
import com.travelassistant.search.dto.request.RatingRequest;
import com.travelassistant.search.dto.request.ReplyRequest;
import com.travelassistant.search.dto.response.DestinationResponse;
import com.travelassistant.search.dto.response.ProvinceRankingResponse;
import com.travelassistant.search.dto.response.RatingResponse;
import com.travelassistant.search.entity.Destination;
import com.travelassistant.search.entity.GuideRating;
import com.travelassistant.search.entity.Rating;
import com.travelassistant.search.exception.AppException;
import com.travelassistant.search.exception.ErrorCode;
import com.travelassistant.search.repository.DestinationRepository;
import com.travelassistant.search.repository.GuideRatingRepository;
import com.travelassistant.search.repository.RatingRepository;
import com.travelassistant.search.repository.httpclient.ProfileClient;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class DestinationService {
    DestinationRepository destinationRepository;
    RatingRepository ratingRepository;
    GuideRatingRepository guideRatingRepository;
    ProfileClient profileClient;

    public List<DestinationResponse> getRanking(String province, String sortBy, String type) {
        String userId = currentUserIdOrNull();

        Sort sort = switch (sortBy == null ? "rating" : sortBy) {
            case "name" -> Sort.by(Sort.Direction.ASC, "name");
            case "province" -> Sort.by(Sort.Direction.ASC, "province").and(Sort.by(Sort.Direction.ASC, "name"));
            default -> Sort.by(Sort.Direction.DESC, "averageRating").and(Sort.by(Sort.Direction.DESC, "ratingCount"));
        };

        var destinations = destinationRepository.findAll(sort).stream()
                .filter(d -> province == null || province.isBlank() || province.equalsIgnoreCase(d.getProvince()))
                .filter(d -> type == null || type.isBlank() || type.equalsIgnoreCase(d.getIconKey()))
                .toList();

        List<DestinationResponse> result = new ArrayList<>();
        int rank = 1;
        for (Destination destination : destinations) {
            result.add(toResponse(destination, rank++, userId, false));
        }
        return result;
    }

    // Xếp hạng tỉnh/thành trên trang /destinations dùng đánh giá của các trang tỉnh/điểm nổi bật
    // tĩnh (GuideRating, khoá "province:X" / "spot:X/Y"), vì các trang đó không gắn với bản ghi
    // Destination thật nào trong DB — không còn tính từ Destination/Rating cũ.
    public List<ProvinceRankingResponse> getProvinceRanking() {
        record Acc(double sumStars, int count) {
            Acc plus(int stars) {
                return new Acc(sumStars + stars, count + 1);
            }
        }

        var byProvince = guideRatingRepository.findAll().stream()
                .map(gr -> Map.entry(provinceFromGuideKey(gr.getGuideKey()), gr.getStars()))
                .filter(e -> e.getKey() != null)
                .collect(Collectors.groupingBy(
                        Map.Entry::getKey,
                        Collectors.reducing(new Acc(0, 0), e -> new Acc(e.getValue(), 1),
                                (a, b) -> new Acc(a.sumStars() + b.sumStars(), a.count() + b.count()))));

        List<ProvinceRankingResponse> rows = byProvince.entrySet().stream()
                .map(entry -> {
                    String province = entry.getKey();
                    Acc acc = entry.getValue();
                    double average = Math.round((acc.sumStars() / acc.count()) * 10) / 10.0;
                    return ProvinceRankingResponse.builder()
                            .province(province)
                            .averageRating(average)
                            .ratedDestinationCount(acc.count())
                            .totalDestinationCount(0)
                            .imageUrl(null)
                            .build();
                })
                .sorted(Comparator
                        .comparingDouble(ProvinceRankingResponse::getAverageRating).reversed()
                        .thenComparing(ProvinceRankingResponse::getProvince))
                .toList();

        int rank = 1;
        for (ProvinceRankingResponse row : rows) {
            row.setRank(rank++);
        }
        return rows;
    }

    private String provinceFromGuideKey(String guideKey) {
        if (guideKey == null) return null;
        if (guideKey.startsWith("province:")) return guideKey.substring("province:".length());
        if (guideKey.startsWith("spot:")) {
            String rest = guideKey.substring("spot:".length());
            int idx = rest.indexOf('/');
            return idx >= 0 ? rest.substring(0, idx) : rest;
        }
        return null;
    }

    @PreAuthorize("hasRole('BUSINESS')")
    public List<DestinationResponse> getMine() {
        String userId = currentUserId();
        return destinationRepository.findByOwnerUserId(userId).stream()
                .map(d -> toResponse(d, 0, userId, false))
                .toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    public DestinationResponse assignOwner(String destinationId, AssignOwnerRequest request) {
        Destination destination = destinationRepository
                .findById(destinationId)
                .orElseThrow(() -> new AppException(ErrorCode.DESTINATION_NOT_EXISTED));

        destination.setOwnerUserId(request.getOwnerUserId());
        destinationRepository.save(destination);

        return toResponse(destination, 0, currentUserIdOrNull(), false);
    }

    public DestinationResponse getDestination(String destinationId) {
        String userId = currentUserIdOrNull();
        Destination destination = destinationRepository
                .findById(destinationId)
                .orElseThrow(() -> new AppException(ErrorCode.DESTINATION_NOT_EXISTED));

        return toResponse(destination, 0, userId, true);
    }

    public DestinationResponse rate(String destinationId, RatingRequest request) {
        String userId = currentUserId();

        Destination destination = destinationRepository
                .findById(destinationId)
                .orElseThrow(() -> new AppException(ErrorCode.DESTINATION_NOT_EXISTED));

        Rating rating = ratingRepository
                .findByDestinationIdAndUserId(destinationId, userId)
                .orElseGet(() -> Rating.builder()
                        .destinationId(destinationId)
                        .userId(userId)
                        .createdDate(Instant.now())
                        .build());

        rating.setStars(request.getStars());
        rating.setComment(request.getComment());
        rating.setModifiedDate(Instant.now());
        ratingRepository.save(rating);

        recomputeRanking(destination);

        return toResponse(destination, 0, userId, true);
    }

    public Integer getMyRating(String destinationId) {
        String userId = currentUserId();
        return ratingRepository
                .findByDestinationIdAndUserId(destinationId, userId)
                .map(Rating::getStars)
                .orElse(null);
    }

    public List<RatingResponse> getRatings(String destinationId) {
        return ratingRepository.findByDestinationId(destinationId).stream()
                .sorted(Comparator.comparing(Rating::getCreatedDate).reversed())
                .map(this::toRatingResponse)
                .toList();
    }

    @PreAuthorize("hasAnyRole('ADMIN','BUSINESS','GOVERNMENT')")
    public RatingResponse reply(String destinationId, String ratingId, ReplyRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String actorId = currentUserId();

        Destination destination = destinationRepository
                .findById(destinationId)
                .orElseThrow(() -> new AppException(ErrorCode.DESTINATION_NOT_EXISTED));
        Rating rating = findRatingOrThrow(destinationId, ratingId);

        if (!canReply(authentication, actorId, destination)) throw new AppException(ErrorCode.UNAUTHORIZED);

        rating.setReplyComment(request.getComment());
        rating.setRepliedByUserId(actorId);
        rating.setRepliedAt(Instant.now());
        ratingRepository.save(rating);

        return toRatingResponse(rating);
    }

    public void deleteRating(String destinationId, String ratingId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String actorId = currentUserId();

        Rating rating = findRatingOrThrow(destinationId, ratingId);

        boolean isOwner = actorId.equals(rating.getUserId());
        if (!isOwner && !hasRole(authentication, "ADMIN")) throw new AppException(ErrorCode.UNAUTHORIZED);

        ratingRepository.deleteById(ratingId);

        Destination destination = destinationRepository
                .findById(destinationId)
                .orElseThrow(() -> new AppException(ErrorCode.DESTINATION_NOT_EXISTED));
        recomputeRanking(destination);
    }

    private Rating findRatingOrThrow(String destinationId, String ratingId) {
        Rating rating = ratingRepository.findById(ratingId).orElseThrow(() -> new AppException(ErrorCode.RATING_NOT_EXISTED));
        if (!rating.getDestinationId().equals(destinationId)) throw new AppException(ErrorCode.RATING_NOT_EXISTED);
        return rating;
    }

    private boolean canReply(Authentication authentication, String actorId, Destination destination) {
        if (hasRole(authentication, "ADMIN")) return true;

        if (hasRole(authentication, "BUSINESS")) return actorId.equals(destination.getOwnerUserId());

        if (hasRole(authentication, "GOVERNMENT")) {
            String assignedProvince = getAssignedProvince(actorId);
            return assignedProvince != null && assignedProvince.equalsIgnoreCase(destination.getProvince());
        }

        return false;
    }

    private String getAssignedProvince(String userId) {
        try {
            return profileClient.getProfile(userId).getResult().getAssignedProvince();
        } catch (Exception e) {
            log.warn("Could not resolve profile/assignedProvince for user {}", userId, e);
            return null;
        }
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }

    private RatingResponse toRatingResponse(Rating rating) {
        return RatingResponse.builder()
                .id(rating.getId())
                .userId(rating.getUserId())
                .stars(rating.getStars())
                .comment(rating.getComment())
                .createdDate(rating.getCreatedDate())
                .replyComment(rating.getReplyComment())
                .repliedByUserId(rating.getRepliedByUserId())
                .repliedAt(rating.getRepliedAt())
                .build();
    }

    private void recomputeRanking(Destination destination) {
        var ratings = ratingRepository.findByDestinationId(destination.getId());
        int count = ratings.size();
        double average = count == 0
                ? 0.0
                : ratings.stream().mapToInt(Rating::getStars).average().orElse(0.0);

        destination.setRatingCount(count);
        destination.setAverageRating(Math.round(average * 10) / 10.0);
        destinationRepository.save(destination);
    }

    private DestinationResponse toResponse(Destination destination, int rank, String userId, boolean includeArticle) {
        Integer myRating = userId == null
                ? null
                : ratingRepository
                        .findByDestinationIdAndUserId(destination.getId(), userId)
                        .map(Rating::getStars)
                        .orElse(null);

        return DestinationResponse.builder()
                .id(destination.getId())
                .name(destination.getName())
                .province(destination.getProvince())
                .tag(destination.getTag())
                .iconKey(destination.getIconKey())
                .article(includeArticle ? destination.getArticle() : null)
                .address(destination.getAddress())
                .imageUrl(destination.getImageUrl())
                .ownerUserId(destination.getOwnerUserId())
                .averageRating(destination.getAverageRating())
                .ratingCount(destination.getRatingCount())
                .rank(rank)
                .myRating(myRating)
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
