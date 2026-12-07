package com.travelassistant.identity.entity;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
public class RoleUpgradeRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    String userId;
    String requestedRole;
    String note;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    RoleUpgradeStatus status = RoleUpgradeStatus.PENDING;

    String reviewerId;
    String reviewerNote;
    Instant reviewedAt;
    Instant createdDate;
}
