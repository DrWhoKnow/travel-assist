package com.travelassistant.identity.mapper;

import org.mapstruct.Mapper;

import com.travelassistant.identity.dto.request.PermissionRequest;
import com.travelassistant.identity.dto.response.PermissionResponse;
import com.travelassistant.identity.entity.Permission;

@Mapper(componentModel = "spring")
public interface PermissionMapper {
    Permission toPermission(PermissionRequest request);

    PermissionResponse toPermissionResponse(Permission permission);
}
