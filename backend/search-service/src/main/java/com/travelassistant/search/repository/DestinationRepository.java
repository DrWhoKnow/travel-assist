package com.travelassistant.search.repository;

import com.travelassistant.search.entity.Destination;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DestinationRepository extends MongoRepository<Destination, String> {
    List<Destination> findAll(Sort sort);

    List<Destination> findByOwnerUserId(String ownerUserId);
}
