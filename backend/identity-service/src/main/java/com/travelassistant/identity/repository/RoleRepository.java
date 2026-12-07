package com.travelassistant.identity.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.travelassistant.identity.entity.Role;

@Repository
public interface RoleRepository extends JpaRepository<Role, String> {}
