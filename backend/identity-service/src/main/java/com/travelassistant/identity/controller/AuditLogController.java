package com.travelassistant.identity.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.travelassistant.identity.dto.request.ApiResponse;
import com.travelassistant.identity.dto.response.AuditLogResponse;
import com.travelassistant.identity.service.AuditLogService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/audit-logs")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuditLogController {
    AuditLogService auditLogService;

    @GetMapping
    ApiResponse<List<AuditLogResponse>> getAll() {
        return ApiResponse.<List<AuditLogResponse>>builder()
                .result(auditLogService.getAll())
                .build();
    }
}
