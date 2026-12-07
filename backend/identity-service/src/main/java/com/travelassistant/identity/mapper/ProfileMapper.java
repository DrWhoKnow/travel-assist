package com.travelassistant.identity.mapper;

import org.mapstruct.Mapper;

import com.travelassistant.identity.dto.request.ProfileCreationRequest;
import com.travelassistant.identity.dto.request.UserCreationRequest;

@Mapper(componentModel = "spring")
public interface ProfileMapper {
    ProfileCreationRequest toProfileCreationRequest(UserCreationRequest request);
}
