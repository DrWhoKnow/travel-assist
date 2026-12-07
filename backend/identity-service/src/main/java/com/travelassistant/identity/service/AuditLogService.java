package com.travelassistant.identity.service;

import java.time.Instant;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import com.travelassistant.identity.dto.response.AuditLogResponse;
import com.travelassistant.identity.entity.AuditLog;
import com.travelassistant.identity.repository.AuditLogRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuditLogService {
    AuditLogRepository auditLogRepository;

    public void log(String actorUserId, String action, String targetUserId, String detail) {
        auditLogRepository.save(AuditLog.builder()
                .actorUserId(actorUserId)
                .action(action)
                .targetUserId(targetUserId)
                .detail(detail)
                .createdDate(Instant.now())
                .build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    public List<AuditLogResponse> getAll() {
        return auditLogRepository.findAllByOrderByCreatedDateDesc().stream()
                .map(log -> AuditLogResponse.builder()
                        .id(log.getId())
                        .actorUserId(log.getActorUserId())
                        .action(log.getAction())
                        .targetUserId(log.getTargetUserId())
                        .detail(log.getDetail())
                        .createdDate(log.getCreatedDate())
                        .build())
                .toList();
    }
}
