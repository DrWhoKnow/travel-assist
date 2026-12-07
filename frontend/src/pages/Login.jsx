import { Box, Paper, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { isAuthenticated } from "../services/authenticationService";
import LoginForm from "../components/LoginForm";

export default function Login() {
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated()) {
      navigate("/");
    }
  }, [navigate]);

  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      sx={{
        background: "linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%)",
        p: 2,
      }}
    >
      <Paper
        elevation={6}
        sx={{
          display: "flex",
          width: "100%",
          maxWidth: 960,
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        {/* Left side - brand panel */}
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "50%",
            p: 4,
            textAlign: "center",
            background: "linear-gradient(135deg, #dbeafe 0%, #c7d2fe 100%)",
          }}
        >
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mb: 3,
              background: "linear-gradient(135deg, #3b82f6 0%, #4f46e5 100%)",
              boxShadow: "0 8px 20px rgba(59,130,246,0.35)",
            }}
          >
            <ArrowForwardIcon sx={{ color: "#fff" }} />
          </Box>
          <Typography
            variant="h4"
            fontWeight={700}
            sx={{
              mb: 1.5,
              backgroundImage: "linear-gradient(90deg, #2563eb, #4f46e5)",
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            Travel Assistant
          </Typography>
          <Typography variant="body2" color="text.secondary" maxWidth={280}>
            Đăng nhập để khám phá Việt Nam cùng trợ lý du lịch AI, tìm kiếm những điểm đến hấp
            dẫn và xây dựng hành trình phù hợp với sở thích của bạn.
          </Typography>
        </Box>

        {/* Right side - sign in form */}
        <Box
          sx={{
            width: { xs: "100%", md: "50%" },
            p: { xs: 3, md: 5 },
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            bgcolor: "#fff",
          }}
        >
          <Typography variant="h5" fontWeight={700} gutterBottom>
            Chào mừng trở lại
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Đăng nhập vào tài khoản của bạn
          </Typography>
          <LoginForm />
        </Box>
      </Paper>
    </Box>
  );
}
