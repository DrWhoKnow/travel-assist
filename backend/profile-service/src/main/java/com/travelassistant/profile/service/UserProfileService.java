package com.travelassistant.profile.service;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.travelassistant.profile.dto.request.ProfileCreationRequest;
import com.travelassistant.profile.dto.request.SearchUserRequest;
import com.travelassistant.profile.dto.request.UpdateProfileRequest;
import com.travelassistant.profile.dto.request.UpdateScopeRequest;
import com.travelassistant.profile.dto.response.UserProfileResponse;
import com.travelassistant.profile.entity.UserProfile;
import com.travelassistant.profile.exception.AppException;
import com.travelassistant.profile.exception.ErrorCode;
import com.travelassistant.profile.mapper.UserProfileMapper;
import com.travelassistant.profile.repository.UserProfileRepository;
import com.travelassistant.profile.repository.httpclient.FileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class UserProfileService {
    UserProfileRepository userProfileRepository;
    FileClient fileClient;

    UserProfileMapper userProfileMapper;

    public UserProfileResponse createProfile(ProfileCreationRequest request) {
        UserProfile userProfile = userProfileMapper.toUserProfile(request);
        userProfile = userProfileRepository.save(userProfile);

        return userProfileMapper.toUserProfileResponse(userProfile);
    }

    public UserProfileResponse getByUserId(String userId) {
        UserProfile userProfile = userProfileRepository
                .findByUserId(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        return userProfileMapper.toUserProfileResponse(userProfile);
    }

    public UserProfileResponse getProfile(String id) {
        UserProfile userProfile =
                userProfileRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        return userProfileMapper.toUserProfileResponse(userProfile);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public List<UserProfileResponse> getAllProfiles() {
        var profiles = userProfileRepository.findAll();

        return profiles.stream().map(userProfileMapper::toUserProfileResponse).toList();
    }

    public UserProfileResponse getMyProfile() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        var profile = getOrCreateProfile(userId);

        return userProfileMapper.toUserProfileResponse(profile);
    }

    public UserProfileResponse updateMyProfile(UpdateProfileRequest request) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        var profile = getOrCreateProfile(userId);

        userProfileMapper.update(profile, request);

        return userProfileMapper.toUserProfileResponse(userProfileRepository.save(profile));
    }

    // Tài khoản được seed trực tiếp ở identity-service (vd. ADMIN) không đi qua luồng đăng ký
    // nên không có UserProfile tương ứng ở đây. Tự tạo khi lần đầu đụng tới, để mọi vai trò
    // đều thao tác được với hồ sơ/avatar của chính mình, không riêng tài khoản đăng ký thường.
    private UserProfile getOrCreateProfile(String userId) {
        return userProfileRepository
                .findByUserId(userId)
                .orElseGet(() -> userProfileRepository.save(
                        UserProfile.builder().userId(userId).build()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    public UserProfileResponse updateScope(String userId, UpdateScopeRequest request) {
        var profile = userProfileRepository
                .findByUserId(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        profile.setAssignedProvince(request.getAssignedProvince());

        return userProfileMapper.toUserProfileResponse(userProfileRepository.save(profile));
    }

    public UserProfileResponse updateAvatar(MultipartFile file) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        var profile = getOrCreateProfile(userId);

        var response = fileClient.uploadMedia(file);

        profile.setAvatar(response.getResult().getUrl());

        return userProfileMapper.toUserProfileResponse(userProfileRepository.save(profile));
    }

    public List<UserProfileResponse> search(SearchUserRequest request) {
        var userId = SecurityContextHolder.getContext().getAuthentication().getName();
        List<UserProfile> userProfiles = userProfileRepository.findAllByUsernameLike(request.getKeyword());
        return userProfiles.stream()
                .filter(userProfile -> !userId.equals(userProfile.getUserId()))
                .map(userProfileMapper::toUserProfileResponse)
                .toList();
    }
}
