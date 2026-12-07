package com.travelassistant.identity.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.travelassistant.identity.dto.request.ApiResponse;
import com.travelassistant.identity.dto.request.RoleUpgradeRequestCreateRequest;
import com.travelassistant.identity.dto.request.RoleUpgradeReviewRequest;
import com.travelassistant.identity.dto.response.RoleUpgradeRequestResponse;
import com.travelassistant.identity.entity.RoleUpgradeStatus;
import com.travelassistant.identity.service.RoleUpgradeRequestService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/role-upgrade-requests")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RoleUpgradeRequestController {
    RoleUpgradeRequestService roleUpgradeRequestService;

    @PostMapping
    ApiResponse<RoleUpgradeRequestResponse> create(@RequestBody RoleUpgradeRequestCreateRequest request) {
        return ApiResponse.<RoleUpgradeRequestResponse>builder()
                .result(roleUpgradeRequestService.create(request))
                .build();
    }

    @GetMapping("/me")
    ApiResponse<List<RoleUpgradeRequestResponse>> getMine() {
        return ApiResponse.<List<RoleUpgradeRequestResponse>>builder()
                .result(roleUpgradeRequestService.getMine())
                .build();
    }

    @GetMapping
    ApiResponse<List<RoleUpgradeRequestResponse>> getAll(@RequestParam(required = false) RoleUpgradeStatus status) {
        return ApiResponse.<List<RoleUpgradeRequestResponse>>builder()
                .result(roleUpgradeRequestService.getAll(status))
                .build();
    }

    @PostMapping("/{requestId}/approve")
    ApiResponse<RoleUpgradeRequestResponse> approve(@PathVariable String requestId) {
        return ApiResponse.<RoleUpgradeRequestResponse>builder()
                .result(roleUpgradeRequestService.approve(requestId))
                .build();
    }

    @PostMapping("/{requestId}/reject")
    ApiResponse<RoleUpgradeRequestResponse> reject(
            @PathVariable String requestId, @RequestBody(required = false) RoleUpgradeReviewRequest request) {
        return ApiResponse.<RoleUpgradeRequestResponse>builder()
                .result(roleUpgradeRequestService.reject(requestId, request == null ? null : request.getReason()))
                .build();
    }
}
