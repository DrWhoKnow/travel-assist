package com.travelassistant.chat.mapper;

import java.util.List;

import org.mapstruct.Mapper;

import com.travelassistant.chat.dto.request.ChatMessageRequest;
import com.travelassistant.chat.dto.response.ChatMessageResponse;
import com.travelassistant.chat.entity.ChatMessage;

@Mapper(componentModel = "spring")
public interface ChatMessageMapper {
    ChatMessageResponse toChatMessageResponse(ChatMessage chatMessage);

    ChatMessage toChatMessage(ChatMessageRequest request);

    List<ChatMessageResponse> toChatMessageResponses(List<ChatMessage> chatMessages);
}
