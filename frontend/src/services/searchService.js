import httpClient from "../configurations/httpClient";
import { API } from "../configurations/configuration";
import { getToken } from "./localStorageService";

const authHeader = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const getProvinceRanking = async () => {
  return await httpClient.get(API.PROVINCES, {
    headers: authHeader(),
  });
};

export const getRanking = async ({ province, sortBy, type } = {}) => {
  return await httpClient.get(API.DESTINATIONS, {
    headers: authHeader(),
    params: { province: province || undefined, sortBy: sortBy || undefined, type: type || undefined },
  });
};

export const getMyDestinations = async () => {
  return await httpClient.get(`${API.DESTINATIONS}/mine`, {
    headers: authHeader(),
  });
};

export const assignDestinationOwner = async (destinationId, ownerUserId) => {
  return await httpClient.patch(
    `${API.DESTINATIONS}/${destinationId}/owner`,
    { ownerUserId },
    { headers: authHeader() }
  );
};

export const getDestination = async (destinationId) => {
  return await httpClient.get(`${API.DESTINATIONS}/${destinationId}`, {
    headers: authHeader(),
  });
};

export const rateDestination = async (destinationId, stars, comment) => {
  return await httpClient.post(
    `${API.DESTINATIONS}/${destinationId}/ratings`,
    { stars, comment },
    { headers: authHeader() }
  );
};

export const getRatings = async (destinationId) => {
  return await httpClient.get(`${API.DESTINATIONS}/${destinationId}/ratings`, {
    headers: authHeader(),
  });
};

export const replyToRating = async (destinationId, ratingId, comment) => {
  return await httpClient.post(
    `${API.DESTINATIONS}/${destinationId}/ratings/${ratingId}/reply`,
    { comment },
    { headers: authHeader() }
  );
};

export const deleteRating = async (destinationId, ratingId) => {
  return await httpClient.delete(`${API.DESTINATIONS}/${destinationId}/ratings/${ratingId}`, {
    headers: authHeader(),
  });
};

// Đánh giá/bình luận cho các trang tỉnh/điểm nổi bật tĩnh (province guide & spotlight guide),
// định danh bằng guideKey (ví dụ "province:Bắc Ninh" hoặc "spot:Lào Cai/SaPa") thay vì destinationId.
export const getGuideRatings = async (guideKey) => {
  return await httpClient.get(API.GUIDE_RATINGS, {
    headers: authHeader(),
    params: { key: guideKey },
  });
};

export const rateGuide = async (guideKey, stars, comment) => {
  return await httpClient.post(
    API.GUIDE_RATINGS,
    { stars, comment },
    { headers: authHeader(), params: { key: guideKey } }
  );
};

export const getGuideRatingAverages = async () => {
  return await httpClient.get(`${API.GUIDE_RATINGS}/averages`, {
    headers: authHeader(),
  });
};

export const getMyGuideRating = async (guideKey) => {
  return await httpClient.get(`${API.GUIDE_RATINGS}/me`, {
    headers: authHeader(),
    params: { key: guideKey },
  });
};

export const deleteGuideRating = async (ratingId) => {
  return await httpClient.delete(`${API.GUIDE_RATINGS}/${ratingId}`, {
    headers: authHeader(),
  });
};
