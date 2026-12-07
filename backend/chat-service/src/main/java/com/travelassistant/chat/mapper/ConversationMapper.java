package com.travelassistant.chat.mapper;

import java.util.List;

import org.mapstruct.Mapper;

import com.travelassistant.chat.dto.response.ConversationResponse;
import com.travelassistant.chat.entity.Conversation;

@Mapper(componentModel = "spring")
public interface ConversationMapper {
    ConversationResponse toConversationResponse(Conversation conversation);

    List<ConversationResponse> toConversationResponseList(List<Conversation> conversations);
}
