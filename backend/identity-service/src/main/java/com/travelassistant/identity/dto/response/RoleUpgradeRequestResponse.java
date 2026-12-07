package com.travelassistant.identity.dto.response;

import java.time.Instant;

import com.travelassistant.identity.entity.RoleUpgradeStatus;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RoleUpgradeRequestResponse {
    String id;
    String userId;
    String username;
    String requestedRole;
    String note;
    RoleUpgradeStatus status;
    String reviewerId;
    String reviewerNote;
    Instant reviewedAt;
    Instant createdDate;
}
