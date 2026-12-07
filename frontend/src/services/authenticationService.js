import { getToken, removeToken, setToken } from "./localStorageService";
import httpClient from "../configurations/httpClient";
import { API } from "../configurations/configuration";
import { getRolesFromToken, getUserIdFromToken } from "../utils/jwt";

export const logIn = async (username, password) => {
  const response = await httpClient.post(API.LOGIN, {
    username: username,
    password: password,
  });

  setToken(response.data?.result?.token);

  return response;
};

export const register = async (payload) => {
  return await httpClient.post(API.REGISTER, payload);
};

export const logInWithGoogle = async (idToken) => {
  const response = await httpClient.post(API.GOOGLE_LOGIN, { idToken });

  setToken(response.data?.result?.token);

  return response;
};

export const logOut = () => {
  removeToken();
};

export const isAuthenticated = () => {
  return getToken();
};

export const getRoles = () => getRolesFromToken(getToken());

export const hasRole = (role) => getRoles().includes(role);

export const getCurrentUserId = () => getUserIdFromToken(getToken());
