import chatbotHttpClient from "../configurations/chatbotHttpClient";

const toBackendRole = (from) => (from === "user" ? "user" : "model");

// currentPlace: địa điểm của trang đang xem ({ name, query }) — dữ liệu công khai, không chứa thông tin cá nhân.
export const sendBotReply = async (message, history = [], currentPlace = null) => {
  const response = await chatbotHttpClient.post("/chat", {
    message,
    history: history.map((entry) => ({
      role: toBackendRole(entry.from),
      text: entry.text,
    })),
    current_place: currentPlace ? { name: currentPlace.name, query: currentPlace.query } : null,
  });
  return response.data.reply;
};
