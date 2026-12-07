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
        background: "radial-gradient(900px 500px at 10% 0%, rgba(242,165,65,.22), transparent 60%), radial-gradient(900px 500px at 100% 100%, rgba(15,107,99,.18), transparent 60%), #FAF8F3",
        p: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          display: "flex",
          width: "100%",
          maxWidth: 960,
          borderRadius: 6,
          overflow: "hidden",
          border: "1px solid rgba(14,34,38,.08)",
          boxShadow: "0 30px 80px rgba(14,34,38,.16)",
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
            color: "#fff",
            backgroundImage: "linear-gradient(180deg, rgba(10,74,69,.78), rgba(14,34,38,.92)), url(/hoa_sen.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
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
              background: "linear-gradient(135deg, #F2A541 0%, #E4572E 100%)",
              boxShadow: "0 8px 24px rgba(228,87,46,0.4)",
            }}
          >
            <ArrowForwardIcon sx={{ color: "#fff" }} />
          </Box>
          <Typography
            variant="h4"
            fontWeight={700}
            sx={{
              mb: 1.5,
              color: "#fff",
            }}
          >
            Travel Assistant
          </Typography>
          <Typography variant="body2" sx={{ color: "rgba(255,255,255,.85)" }} maxWidth={300}>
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
