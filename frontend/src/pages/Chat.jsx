import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CircularProgress,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SendIcon from "@mui/icons-material/Send";
import { isAuthenticated } from "../services/authenticationService";
import { sendBotReply } from "../services/chatbotService";
import {
  appendAiMessage,
  createAiConversation,
  getAiConversation,
  getMyAiConversations,
} from "../services/aiConversationService";
import Scene from "./Scene";
import ChatText from "../components/ChatText";

const formatDate = (iso) => (iso ? new Date(iso).toLocaleString("vi-VN") : "");

export default function Chat() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]); // [{role: "user"|"model", text}]
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const loadConversations = () => {
    setLoadingList(true);
    getMyAiConversations()
      .then((response) => setConversations(response.data.result))
      .catch(() => setConversations([]))
      .finally(() => setLoadingList(false));
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    loadConversations();
  }, [navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const openConversation = (id) => {
    setActiveId(id);
    setLoadingDetail(true);
    getAiConversation(id)
      .then((response) => setMessages(response.data.result.messages))
      .catch(() => setMessages([]))
      .finally(() => setLoadingDetail(false));
  };

  const startNewConversation = () => {
    setActiveId(null);
    setMessages([]);
    setInput("");
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setSending(true);

    try {
      const history = messages.map((m) => ({ from: m.role === "user" ? "user" : "bot", text: m.text }));
      const reply = await sendBotReply(text, history);
      setMessages((prev) => [...prev, { role: "model", text: reply }]);

      if (!activeId) {
        // Chưa có cuộc trò chuyện -> tạo mới với tin nhắn đầu tiên, rồi lưu luôn câu trả lời
        const created = await createAiConversation(text);
        const newId = created.data.result.id;
        await appendAiMessage(newId, "model", reply);
        setActiveId(newId);
      } else {
        await appendAiMessage(activeId, "user", text);
        await appendAiMessage(activeId, "model", reply);
      }
      loadConversations();
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "model", text: "Xin lỗi, mình đang gặp sự cố kết nối. Bạn thử lại sau ít phút nhé." },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <Scene>
      <Card
        sx={{
          width: "100%",
          maxWidth: 900,
          height: "75vh",
          boxShadow: 3,
          borderRadius: 2,
          mt: "20px",
          display: "flex",
          overflow: "hidden",
        }}
      >
        {/* Danh sách lịch sử trò chuyện */}
        <Box sx={{ width: 280, borderRight: "1px solid #eee", display: "flex", flexDirection: "column" }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ p: 1.5, borderBottom: "1px solid #eee" }}
          >
            <Typography sx={{ fontWeight: 700, fontSize: 15 }}>Lịch sử trò chuyện</Typography>
            <IconButton size="small" onClick={startNewConversation} title="Cuộc trò chuyện mới">
              <AddIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Box sx={{ flexGrow: 1, overflowY: "auto" }}>
            {loadingList ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                <CircularProgress size={24} />
              </Box>
            ) : conversations.length === 0 ? (
              <Typography sx={{ p: 2, fontSize: 13, color: "text.secondary" }}>
                Chưa có cuộc trò chuyện nào được lưu. Hãy bắt đầu chat với trợ lý AI.
              </Typography>
            ) : (
              <List disablePadding>
                {conversations.map((c) => (
                  <ListItemButton
                    key={c.id}
                    selected={c.id === activeId}
                    onClick={() => openConversation(c.id)}
                    sx={{ display: "block", py: 1 }}
                  >
                    <ListItemText
                      primary={c.title}
                      secondary={formatDate(c.modifiedDate)}
                      primaryTypographyProps={{ fontSize: 13, fontWeight: 600, noWrap: true }}
                      secondaryTypographyProps={{ fontSize: 11 }}
                    />
                  </ListItemButton>
                ))}
              </List>
            )}
          </Box>
        </Box>

        {/* Nội dung cuộc trò chuyện */}
        <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
          <Box
            sx={{
              flexGrow: 1,
              overflowY: "auto",
              px: 2,
              py: 2,
              bgcolor: "#f5f6fa",
              display: "flex",
              flexDirection: "column",
              gap: 1,
            }}
          >
            {loadingDetail ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                <CircularProgress size={24} />
              </Box>
            ) : messages.length === 0 ? (
              <Typography sx={{ color: "text.secondary", fontSize: 14, textAlign: "center", mt: 4 }}>
                {activeId ? "Cuộc trò chuyện chưa có tin nhắn." : "Nhập tin nhắn để bắt đầu cuộc trò chuyện mới."}
              </Typography>
            ) : (
              messages.map((message, index) => (
                <Box
                  key={index}
                  sx={{ alignSelf: message.role === "user" ? "flex-end" : "flex-start", maxWidth: "75%" }}
                >
                  <Box
                    sx={{
                      bgcolor: message.role === "user" ? "primary.main" : "white",
                      color: message.role === "user" ? "white" : "text.primary",
                      px: 1.5,
                      py: 1,
                      borderRadius: 2,
                      boxShadow: 1,
                      fontSize: 14,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    <ChatText text={message.text} />
                  </Box>
                </Box>
              ))
            )}
            {sending && (
              <Box sx={{ alignSelf: "flex-start", maxWidth: "75%" }}>
                <Box sx={{ bgcolor: "white", color: "text.secondary", px: 1.5, py: 1, borderRadius: 2, boxShadow: 1, fontSize: 14 }}>
                  Đang soạn trả lời...
                </Box>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </Box>

          <Divider />
          <Stack direction="row" spacing={1} sx={{ p: 1.5 }}>
            <TextField
              size="small"
              fullWidth
              placeholder="Nhập câu hỏi của bạn..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <IconButton color="primary" onClick={handleSend} disabled={!input.trim() || sending} aria-label="Gửi">
              <SendIcon />
            </IconButton>
          </Stack>
        </Box>
      </Card>
    </Scene>
  );
}
