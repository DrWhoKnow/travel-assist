package com.travelassistant.identity.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.travelassistant.identity.entity.RoleUpgradeRequest;
import com.travelassistant.identity.entity.RoleUpgradeStatus;

@Repository
public interface RoleUpgradeRequestRepository extends JpaRepository<RoleUpgradeRequest, String> {
    List<RoleUpgradeRequest> findAllByStatusOrderByCreatedDateDesc(RoleUpgradeStatus status);

    List<RoleUpgradeRequest> findAllByOrderByCreatedDateDesc();

    List<RoleUpgradeRequest> findAllByUserIdOrderByCreatedDateDesc(String userId);

    Optional<RoleUpgradeRequest> findByUserIdAndRequestedRoleAndStatus(
            String userId, String requestedRole, RoleUpgradeStatus status);
}
