package com.travelassistant.search.repository;

import com.travelassistant.search.entity.Rating;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface RatingRepository extends MongoRepository<Rating, String> {
    Optional<Rating> findByDestinationIdAndUserId(String destinationId, String userId);

    List<Rating> findByDestinationId(String destinationId);
}
