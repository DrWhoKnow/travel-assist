import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  Avatar,
  Badge,
  Box,
  Fab,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
  Zoom,
} from "@mui/material";
import ChatBubbleIcon from "@mui/icons-material/ChatBubble";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import DirectionsIcon from "@mui/icons-material/Directions";
import { sendBotReply } from "../services/chatbotService";
import { createAiConversation, appendAiMessage } from "../services/aiConversationService";
import { isAuthenticated } from "../services/authenticationService";
import LoginForm from "./LoginForm";
import ChatText from "./ChatText";
import { useNavigation } from "./NavigationProvider";

const GREETING = {
  from: "bot",
  text: "Chào bạn! Mình là trợ lý du lịch AI của Travel Assist. Bạn muốn khám phá điểm đến nào hôm nay?",
};

const ChatbotWidget = forwardRef(function ChatbotWidget(_, ref) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loggedIn, setLoggedIn] = useState(isAuthenticated());
  const { currentDestination, openNavigation } = useNavigation();
  const messagesEndRef = useRef(null);
  // Id cuộc trò chuyện đang lưu lịch sử (chỉ tạo khi người dùng đã đăng nhập); dùng ref để
  // tránh bị stale khi truy cập trong callback async
  const conversationIdRef = useRef(null);
  // Hàng đợi câu hỏi gửi tới khi bot đang trả lời câu trước, để không bị rớt mất
  const queueRef = useRef([]);
  // Câu hỏi cuối cùng đã gửi, để bỏ qua các lần gọi askAbout lặp lại liên tiếp (ví dụ Enter nhiều lần)
  const lastSentRef = useRef(null);
  // Câu hỏi đang chờ người dùng đăng nhập xong mới gửi
  const pendingAfterLoginRef = useRef(null);

  // Lưu lịch sử trò chuyện vào chat-service (best-effort — lỗi lưu không làm gián đoạn chat)
  const persistExchange = async (userText, botText) => {
    if (!isAuthenticated()) return;
    try {
      if (!conversationIdRef.current) {
        const response = await createAiConversation(userText);
        conversationIdRef.current = response.data.result.id;
        await appendAiMessage(conversationIdRef.current, "model", botText);
      } else {
        await appendAiMessage(conversationIdRef.current, "user", userText);
        await appendAiMessage(conversationIdRef.current, "model", botText);
      }
    } catch {
      // Bỏ qua lỗi lưu lịch sử, không ảnh hưởng trải nghiệm chat trực tiếp
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const handleToggle = () => {
    // Trạng thái đăng nhập có thể đã thay đổi (ví dụ đăng nhập ở thanh điều hướng) từ lần mở trước
    setLoggedIn(isAuthenticated());
    setOpen((prev) => !prev);
  };

  const sendMessage = async (text) => {
    if (!text || sending) return;

    const history = messages;
    setMessages((prev) => [...prev, { from: "user", text }]);
    setSending(true);

    try {
      const reply = await sendBotReply(text, history, currentDestination);
      setMessages((prev) => [...prev, { from: "bot", text: reply }]);
      persistExchange(text, reply);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          from: "bot",
          text: "Xin lỗi, mình đang gặp sự cố kết nối. Bạn thử lại sau ít phút nhé.",
        },
      ]);
    } finally {
      setSending(false);
      const next = queueRef.current.shift();
      if (next) sendMessage(next);
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    await sendMessage(text);
  };

  useImperativeHandle(ref, () => ({
    askAbout: (rawText) => {
      const text = rawText?.trim();
      if (!text || text === lastSentRef.current) return;
      lastSentRef.current = text;
      setOpen(true);

      if (!isAuthenticated()) {
        pendingAfterLoginRef.current = text;
        setLoggedIn(false);
        return;
      }

      if (sending) {
        queueRef.current.push(text);
      } else {
        sendMessage(text);
      }
    },
  }));

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <Box sx={{ position: "fixed", bottom: 24, right: 24, zIndex: 1300 }}>
      <Zoom in={open}>
        <Paper
          elevation={6}
          sx={{
            position: "absolute",
            bottom: 80,
            right: 0,
            width: 340,
            height: 460,
            borderRadius: 3,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {!loggedIn ? (
            <Box
              sx={{
                flexGrow: 1,
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Box
                sx={{
                  position: "relative",
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  borderRadius: "0 0 16px 16px",
                  display: "flex",
                  flexDirection: "column",
                  px: 2,
                  pt: 1.5,
                  pb: 1.5,
                  gap: 0.5,
                }}
              >
                <IconButton
                  size="small"
                  onClick={handleToggle}
                  aria-label="Đóng hộp chat"
                  sx={{ position: "absolute", top: 4, right: 4, color: "inherit" }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
                <Stack direction="row" spacing={1.2} alignItems="center">
                  <Box
                    component="img"
                    src="/logo/vietnamDigitalTourism.png"
                    alt="Travel Assistant"
                    sx={{ width: 32, height: 32, borderRadius: "6px", bgcolor: "white", flexShrink: 0 }}
                  />
                  <Typography sx={{ fontWeight: 700, fontSize: 15 }}>Travel Assistant</Typography>
                </Stack>
                <Typography sx={{ fontSize: 12, opacity: 0.95 }}>
                  Chào mừng bạn đến với trang. Vui lòng nhập thông tin trước khi bắt đầu trò
                  chuyện.
                </Typography>
              </Box>

              <Box
                sx={{
                  bgcolor: "white",
                  px: 2,
                  py: 1.5,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <Box width="100%">
                  <LoginForm
                    onSuccess={() => {
                      setLoggedIn(true);
                      const pending = pendingAfterLoginRef.current;
                      pendingAfterLoginRef.current = null;
                      if (pending) sendMessage(pending);
                    }}
                    googleButtonWidth={240}
                    compact
                  />
                </Box>
              </Box>
            </Box>
          ) : (
            <>
              <Box
                sx={{
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  px: 2,
                  py: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Avatar sx={{ bgcolor: "primary.dark", width: 32, height: 32 }}>
                    <SmartToyIcon fontSize="small" />
                  </Avatar>
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                      Trợ lý du lịch AI
                    </Typography>
                    <Typography sx={{ fontSize: 11, opacity: 0.85 }}>
                      Luôn sẵn sàng hỗ trợ bạn
                    </Typography>
                  </Box>
                </Stack>
                <IconButton
                  size="small"
                  onClick={handleToggle}
                  sx={{ color: "inherit" }}
                  aria-label="Đóng hộp chat"
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>

              <Box
                sx={{
                  flexGrow: 1,
                  overflowY: "auto",
                  px: 1.5,
                  py: 2,
                  bgcolor: "#f5f6fa",
                  display: "flex",
                  flexDirection: "column",
                  gap: 1,
                }}
              >
                {messages.map((message, index) => (
              <Box
                key={index}
                sx={{
                  alignSelf: message.from === "user" ? "flex-end" : "flex-start",
                  maxWidth: "80%",
                }}
              >
                <Box
                  sx={{
                    bgcolor: message.from === "user" ? "primary.main" : "white",
                    color: message.from === "user" ? "white" : "text.primary",
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    boxShadow: 1,
                    fontSize: 14,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  <ChatText text={message.text} onNavigate={() => setOpen(false)} />
                </Box>
              </Box>
            ))}
            {sending && (
              <Box sx={{ alignSelf: "flex-start", maxWidth: "80%" }}>
                <Box
                  sx={{
                    bgcolor: "white",
                    color: "text.secondary",
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    boxShadow: 1,
                    fontSize: 14,
                  }}
                >
                  Đang soạn trả lời...
                </Box>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              px: 1.5,
              py: 1.5,
              borderTop: "1px solid #eee",
              bgcolor: "white",
            }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Nhập câu hỏi của bạn..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <IconButton
              color="primary"
              onClick={handleSend}
              disabled={!input.trim() || sending}
              aria-label="Gửi"
            >
              <SendIcon />
            </IconButton>
          </Box>
            </>
          )}
        </Paper>
      </Zoom>

      {currentDestination && (
        <Fab
          color="success"
          onClick={() => openNavigation(currentDestination)}
          aria-label={`Chỉ đường đến ${currentDestination.name} bằng Google Maps`}
          sx={{
            position: "absolute",
            right: 0,
            bottom: open ? 80 + 460 + 12 : 72,
            transition: "bottom 0.25s ease",
          }}
        >
          <DirectionsIcon />
        </Fab>
      )}

      <Fab color="primary" onClick={handleToggle} aria-label="Mở hộp chat">
        {open ? (
          <CloseIcon />
        ) : (
          <Badge color="error" variant="dot">
            <ChatBubbleIcon />
          </Badge>
        )}
      </Fab>
    </Box>
  );
});

export default ChatbotWidget;
