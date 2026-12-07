package com.travelassistant.chat.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.travelassistant.chat.entity.AiConversation;

public interface AiConversationRepository extends MongoRepository<AiConversation, String> {
    List<AiConversation> findByUserIdOrderByModifiedDateDesc(String userId);

    long countByUserId(String userId);

    // Dùng để tìm cuộc trò chuyện cũ nhất của người dùng khi cần xóa để nhường chỗ cho cuộc mới
    Optional<AiConversation> findFirstByUserIdOrderByModifiedDateAsc(String userId);
}
