package com.travelassistant.identity.dto.response;

import java.time.Instant;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AuditLogResponse {
    String id;
    String actorUserId;
    String action;
    String targetUserId;
    String detail;
    Instant createdDate;
}
