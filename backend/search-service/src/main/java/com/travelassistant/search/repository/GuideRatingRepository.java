package com.travelassistant.search.repository;

import com.travelassistant.search.entity.GuideRating;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface GuideRatingRepository extends MongoRepository<GuideRating, String> {
    Optional<GuideRating> findByGuideKeyAndUserId(String guideKey, String userId);

    List<GuideRating> findByGuideKey(String guideKey);
}
