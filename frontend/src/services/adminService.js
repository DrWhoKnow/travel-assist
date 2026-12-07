import httpClient from "../configurations/httpClient";
import { API } from "../configurations/configuration";
import { getToken } from "./localStorageService";

const authHeader = () => ({ Authorization: `Bearer ${getToken()}` });

export const getUsers = async (keyword) => {
  return await httpClient.get(API.USERS, {
    headers: authHeader(),
    params: { keyword: keyword || undefined },
  });
};

export const updateUser = async (userId, payload) => {
  return await httpClient.put(`${API.USERS}/${userId}`, payload, {
    headers: authHeader(),
  });
};

export const deleteUser = async (userId) => {
  return await httpClient.delete(`${API.USERS}/${userId}`, {
    headers: authHeader(),
  });
};

export const getRoles = async () => {
  return await httpClient.get(API.ROLES, { headers: authHeader() });
};

export const getMyRoleUpgradeRequests = async () => {
  return await httpClient.get(`${API.ROLE_UPGRADE_REQUESTS}/me`, {
    headers: authHeader(),
  });
};

export const getRoleUpgradeRequests = async (status) => {
  return await httpClient.get(API.ROLE_UPGRADE_REQUESTS, {
    headers: authHeader(),
    params: { status: status || undefined },
  });
};

export const createRoleUpgradeRequest = async (requestedRole, note) => {
  return await httpClient.post(
    API.ROLE_UPGRADE_REQUESTS,
    { requestedRole, note },
    { headers: authHeader() }
  );
};

export const approveRoleUpgradeRequest = async (requestId) => {
  return await httpClient.post(
    `${API.ROLE_UPGRADE_REQUESTS}/${requestId}/approve`,
    {},
    { headers: authHeader() }
  );
};

export const rejectRoleUpgradeRequest = async (requestId, reason) => {
  return await httpClient.post(
    `${API.ROLE_UPGRADE_REQUESTS}/${requestId}/reject`,
    { reason },
    { headers: authHeader() }
  );
};

export const getAuditLogs = async () => {
  return await httpClient.get(API.AUDIT_LOGS, { headers: authHeader() });
};

export const updateUserScope = async (userId, assignedProvince) => {
  return await httpClient.patch(
    `${API.UPDATE_SCOPE}/${userId}/scope`,
    { assignedProvince },
    { headers: authHeader() }
  );
};
