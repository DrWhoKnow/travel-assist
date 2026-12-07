package com.travelassistant.identity.service;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.travelassistant.identity.constant.PredefinedRole;
import com.travelassistant.identity.dto.request.RoleUpgradeRequestCreateRequest;
import com.travelassistant.identity.dto.response.RoleUpgradeRequestResponse;
import com.travelassistant.identity.entity.Role;
import com.travelassistant.identity.entity.RoleUpgradeRequest;
import com.travelassistant.identity.entity.RoleUpgradeStatus;
import com.travelassistant.identity.entity.User;
import com.travelassistant.identity.exception.AppException;
import com.travelassistant.identity.exception.ErrorCode;
import com.travelassistant.identity.repository.RoleRepository;
import com.travelassistant.identity.repository.RoleUpgradeRequestRepository;
import com.travelassistant.identity.repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RoleUpgradeRequestService {
    private static final Set<String> UPGRADABLE_ROLES =
            Set.of(PredefinedRole.BUSINESS_ROLE, PredefinedRole.GOVERNMENT_ROLE);

    RoleUpgradeRequestRepository roleUpgradeRequestRepository;
    UserRepository userRepository;
    RoleRepository roleRepository;
    AuditLogService auditLogService;

    public RoleUpgradeRequestResponse create(RoleUpgradeRequestCreateRequest request) {
        String userId = currentUserId();
        String requestedRole = request.getRequestedRole();

        if (requestedRole == null || !UPGRADABLE_ROLES.contains(requestedRole))
            throw new AppException(ErrorCode.ROLE_UPGRADE_REQUEST_INVALID);

        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        boolean alreadyHasRole = user.getRoles() != null
                && user.getRoles().stream().anyMatch(r -> r.getName().equals(requestedRole));
        boolean hasPendingRequest = roleUpgradeRequestRepository
                .findByUserIdAndRequestedRoleAndStatus(userId, requestedRole, RoleUpgradeStatus.PENDING)
                .isPresent();

        if (alreadyHasRole || hasPendingRequest) throw new AppException(ErrorCode.ROLE_UPGRADE_REQUEST_INVALID);

        var saved = roleUpgradeRequestRepository.save(RoleUpgradeRequest.builder()
                .userId(userId)
                .requestedRole(requestedRole)
                .note(request.getNote())
                .createdDate(Instant.now())
                .build());

        return toResponse(saved, user.getUsername());
    }

    public List<RoleUpgradeRequestResponse> getMine() {
        String userId = currentUserId();
        return roleUpgradeRequestRepository.findAllByUserIdOrderByCreatedDateDesc(userId).stream()
                .map(r -> toResponse(r, null))
                .toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    public List<RoleUpgradeRequestResponse> getAll(RoleUpgradeStatus status) {
        var requests = status == null
                ? roleUpgradeRequestRepository.findAllByOrderByCreatedDateDesc()
                : roleUpgradeRequestRepository.findAllByStatusOrderByCreatedDateDesc(status);

        return requests.stream()
                .map(r -> toResponse(
                        r,
                        userRepository
                                .findById(r.getUserId())
                                .map(User::getUsername)
                                .orElse(null)))
                .toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    public RoleUpgradeRequestResponse approve(String requestId) {
        String actorId = currentUserId();
        RoleUpgradeRequest request = getPendingOrThrow(requestId);

        User user = userRepository
                .findById(request.getUserId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        roleRepository.findById(request.getRequestedRole()).ifPresent(role -> {
            Set<Role> roles = new HashSet<>(user.getRoles() == null ? Set.of() : user.getRoles());
            roles.add(role);
            user.setRoles(roles);
            userRepository.save(user);
        });

        request.setStatus(RoleUpgradeStatus.APPROVED);
        request.setReviewerId(actorId);
        request.setReviewedAt(Instant.now());
        roleUpgradeRequestRepository.save(request);

        auditLogService.log(
                actorId, "ROLE_UPGRADE_APPROVED", user.getId(), "requestedRole=" + request.getRequestedRole());

        return toResponse(request, user.getUsername());
    }

    @PreAuthorize("hasRole('ADMIN')")
    public RoleUpgradeRequestResponse reject(String requestId, String reason) {
        String actorId = currentUserId();
        RoleUpgradeRequest request = getPendingOrThrow(requestId);

        request.setStatus(RoleUpgradeStatus.REJECTED);
        request.setReviewerId(actorId);
        request.setReviewerNote(reason);
        request.setReviewedAt(Instant.now());
        roleUpgradeRequestRepository.save(request);

        auditLogService.log(actorId, "ROLE_UPGRADE_REJECTED", request.getUserId(), reason);

        String username = userRepository
                .findById(request.getUserId())
                .map(User::getUsername)
                .orElse(null);
        return toResponse(request, username);
    }

    private RoleUpgradeRequest getPendingOrThrow(String requestId) {
        RoleUpgradeRequest request = roleUpgradeRequestRepository
                .findById(requestId)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_UPGRADE_REQUEST_NOT_EXISTED));

        if (request.getStatus() != RoleUpgradeStatus.PENDING)
            throw new AppException(ErrorCode.ROLE_UPGRADE_REQUEST_ALREADY_REVIEWED);

        return request;
    }

    private RoleUpgradeRequestResponse toResponse(RoleUpgradeRequest request, String username) {
        return RoleUpgradeRequestResponse.builder()
                .id(request.getId())
                .userId(request.getUserId())
                .username(username)
                .requestedRole(request.getRequestedRole())
                .note(request.getNote())
                .status(request.getStatus())
                .reviewerId(request.getReviewerId())
                .reviewerNote(request.getReviewerNote())
                .reviewedAt(request.getReviewedAt())
                .createdDate(request.getCreatedDate())
                .build();
    }

    private String currentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}
