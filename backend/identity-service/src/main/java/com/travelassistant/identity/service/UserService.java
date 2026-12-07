package com.travelassistant.identity.service;

import java.util.HashSet;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.travelassistant.event.dto.NotificationEvent;
import com.travelassistant.identity.constant.PredefinedRole;
import com.travelassistant.identity.dto.request.ChangePasswordRequest;
import com.travelassistant.identity.dto.request.UserCreationRequest;
import com.travelassistant.identity.dto.request.UserUpdateRequest;
import com.travelassistant.identity.dto.response.UserResponse;
import com.travelassistant.identity.entity.Role;
import com.travelassistant.identity.entity.User;
import com.travelassistant.identity.exception.AppException;
import com.travelassistant.identity.exception.ErrorCode;
import com.travelassistant.identity.mapper.ProfileMapper;
import com.travelassistant.identity.mapper.UserMapper;
import com.travelassistant.identity.repository.RoleRepository;
import com.travelassistant.identity.repository.UserRepository;
import com.travelassistant.identity.repository.httpclient.ProfileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class UserService {
    UserRepository userRepository;
    RoleRepository roleRepository;
    UserMapper userMapper;
    ProfileMapper profileMapper;
    PasswordEncoder passwordEncoder;
    ProfileClient profileClient;
    KafkaTemplate<String, Object> kafkaTemplate;
    AuditLogService auditLogService;

    public UserResponse createUser(UserCreationRequest request) {
        User user = userMapper.toUser(request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        HashSet<Role> roles = new HashSet<>();

        roleRepository.findById(PredefinedRole.USER_ROLE).ifPresent(roles::add);

        user.setRoles(roles);
        user.setEmailVerified(false);
        user.setEnabled(true);

        try {
            user = userRepository.save(user);
        } catch (DataIntegrityViolationException exception) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }

        var profileRequest = profileMapper.toProfileCreationRequest(request);
        profileRequest.setUserId(user.getId());

        profileClient.createProfile(profileRequest);

        NotificationEvent notificationEvent = NotificationEvent.builder()
                .channel("EMAIL")
                .recipient(request.getEmail())
                .subject("Welcome to bookteria")
                .body("Hello, " + request.getUsername())
                .build();

        // Publish message to kafka (best-effort: must not fail user creation if the broker is unavailable)
        try {
            kafkaTemplate.send("notification-delivery", notificationEvent);
        } catch (Exception exception) {
            log.warn("Failed to publish welcome notification for user {}", user.getId(), exception);
        }

        return userMapper.toUserResponse(user);
    }

    public UserResponse getMyInfo() {
        var context = SecurityContextHolder.getContext();
        String userId = context.getAuthentication().getName();

        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        return userMapper.toUserResponse(user);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse updateUser(String userId, UserUpdateRequest request) {
        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        String actorId = currentUserId();

        userMapper.updateUser(user, request);
        if (StringUtils.hasText(request.getPassword())) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        if (request.getRoles() != null) {
            var roles = roleRepository.findAllById(request.getRoles());
            user.setRoles(new HashSet<>(roles));
            auditLogService.log(
                    actorId,
                    "ROLE_CHANGE",
                    userId,
                    "roles=" + roles.stream().map(Role::getName).toList());
        }

        if (request.getEnabled() != null && request.getEnabled() != user.isEnabled()) {
            user.setEnabled(request.getEnabled());
            auditLogService.log(actorId, request.getEnabled() ? "ACCOUNT_UNLOCK" : "ACCOUNT_LOCK", userId, null);
        }

        return userMapper.toUserResponse(userRepository.save(user));
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void deleteUser(String userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        String actorId = currentUserId();
        if (userId.equals(actorId)) throw new AppException(ErrorCode.CANNOT_DELETE_SELF);

        userRepository.delete(user);
        auditLogService.log(actorId, "ACCOUNT_DELETE", userId, "username=" + user.getUsername());
    }

    @PreAuthorize("hasRole('ADMIN')")
    public List<UserResponse> getUsers(String keyword) {
        var users = StringUtils.hasText(keyword)
                ? userRepository.findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(keyword, keyword)
                : userRepository.findAll();
        return users.stream().map(userMapper::toUserResponse).toList();
    }

    private String currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null ? null : authentication.getName();
    }

    public void changePassword(ChangePasswordRequest request) {
        String userId = currentUserId();
        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
            throw new AppException(ErrorCode.OLD_PASSWORD_INCORRECT);
        }

        if (!StringUtils.hasText(request.getNewPassword())
                || request.getNewPassword().length() < 6) {
            throw new AppException(ErrorCode.INVALID_PASSWORD);
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse getUser(String id) {
        return userMapper.toUserResponse(
                userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED)));
    }
}
