import axios from "axios";
import { CONFIG } from "./configuration";

const chatbotHttpClient = axios.create({
  baseURL: CONFIG.CHATBOT_API,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

export default chatbotHttpClient;
