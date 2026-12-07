package com.travelassistant.profile.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

import com.travelassistant.profile.dto.request.ProfileCreationRequest;
import com.travelassistant.profile.dto.request.UpdateProfileRequest;
import com.travelassistant.profile.dto.response.UserProfileResponse;
import com.travelassistant.profile.entity.UserProfile;

@Mapper(componentModel = "spring")
public interface UserProfileMapper {
    UserProfile toUserProfile(ProfileCreationRequest request);

    UserProfileResponse toUserProfileResponse(UserProfile entity);

    void update(@MappingTarget UserProfile entity, UpdateProfileRequest request);
}
