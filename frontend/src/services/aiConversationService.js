import httpClient from "../configurations/httpClient";
import { API } from "../configurations/configuration";
import { getToken } from "./localStorageService";

const authHeader = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Lấy danh sách tóm tắt các cuộc trò chuyện AI đã lưu của người dùng hiện tại (mới nhất trước)
export const getMyAiConversations = async () => {
  return await httpClient.get(API.AI_CONVERSATIONS, { headers: authHeader() });
};

// Lấy đầy đủ nội dung 1 cuộc trò chuyện để xem lại/tiếp tục
export const getAiConversation = async (conversationId) => {
  return await httpClient.get(`${API.AI_CONVERSATIONS}/${conversationId}`, {
    headers: authHeader(),
  });
};

// Tạo cuộc trò chuyện mới với tin nhắn đầu tiên của người dùng
export const createAiConversation = async (message) => {
  return await httpClient.post(API.AI_CONVERSATIONS, { message }, { headers: authHeader() });
};

// Thêm 1 tin nhắn (của người dùng hoặc trợ lý AI) vào cuộc trò chuyện đã có
export const appendAiMessage = async (conversationId, role, text) => {
  return await httpClient.post(
    `${API.AI_CONVERSATIONS}/${conversationId}/messages`,
    { role, text },
    { headers: authHeader() }
  );
};
