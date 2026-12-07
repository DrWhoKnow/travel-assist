import {
  Box,
  Button,
  Divider,
  TextField,
  Snackbar,
  Alert,
  IconButton,
  InputAdornment,
  CircularProgress,
} from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { logIn, logInWithGoogle } from "../services/authenticationService";
import { getErrorMessage } from "../utils/errorMessage";

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID?.trim();

// Form đăng nhập tái sử dụng được (dùng ở trang /login và trong khung chatbot khi chưa đăng
// nhập), chứa đúng logic xác thực hiện có — không nhân bản logic đăng nhập ở nơi khác.
export default function LoginForm({ onSuccess, googleButtonWidth = 320, compact = false }) {
  const navigate = useNavigate();
  const googleButtonRef = useRef(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [snackBarOpen, setSnackBarOpen] = useState(false);
  const [snackBarMessage, setSnackBarMessage] = useState("");

  const handleCloseSnackBar = (event, reason) => {
    if (reason === "clickaway") return;
    setSnackBarOpen(false);
  };

  const handleSuccess = () => {
    if (onSuccess) {
      onSuccess();
    } else {
      navigate("/");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await logIn(username, password);
      handleSuccess();
    } catch (error) {
      setSnackBarMessage(getErrorMessage(error, "Đăng nhập thất bại. Vui lòng thử lại."));
      setSnackBarOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credentialResponse) => {
    try {
      await logInWithGoogle(credentialResponse.credential);
      handleSuccess();
    } catch (error) {
      setSnackBarMessage(getErrorMessage(error, "Đăng nhập Google thất bại."));
      setSnackBarOpen(true);
    }
  };

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    let interval;

    const renderGoogleButton = () => {
      if (window.google?.accounts?.id) {
        clearInterval(interval);
        if (cancelled || !googleButtonRef.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCredential,
        });
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: "outline",
          size: "large",
          width: googleButtonWidth,
        });
      }
    };
    renderGoogleButton();
    interval = setInterval(renderGoogleButton, 100);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Snackbar
        open={snackBarOpen}
        onClose={handleCloseSnackBar}
        autoHideDuration={6000}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert onClose={handleCloseSnackBar} severity="error" variant="filled" sx={{ width: "100%" }}>
          {snackBarMessage}
        </Alert>
      </Snackbar>

      <Box
        component="form"
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        width="100%"
        onSubmit={handleSubmit}
      >
        <TextField
          label="Tên đăng nhập"
          placeholder="Nhập tên đăng nhập"
          variant="outlined"
          fullWidth
          size={compact ? "small" : "medium"}
          margin={compact ? "dense" : "normal"}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <TextField
          label="Mật khẩu"
          placeholder="Nhập mật khẩu"
          type={isPasswordVisible ? "text" : "password"}
          variant="outlined"
          fullWidth
          size={compact ? "small" : "medium"}
          margin={compact ? "dense" : "normal"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label="toggle password visibility"
                  onClick={() => setIsPasswordVisible((prev) => !prev)}
                  edge="end"
                >
                  {isPasswordVisible ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
        <Button
          type="submit"
          variant="contained"
          color="primary"
          size={compact ? "medium" : "large"}
          fullWidth
          disabled={submitting}
          sx={compact ? { mt: "8px", mb: "4px" } : { mt: "15px", mb: "8px" }}
        >
          {submitting ? <CircularProgress size={24} color="inherit" /> : "Đăng nhập"}
        </Button>
        <Button component={Link} to="/register" fullWidth sx={{ mb: "12px" }}>
          Đăng ký
        </Button>
        <Divider sx={{ width: "100%" }} />
      </Box>

      <Box
        display="flex"
        flexDirection="column"
        width="100%"
        gap={compact ? "12px" : "25px"}
        mt={compact ? "12px" : "25px"}
      >
        {GOOGLE_CLIENT_ID ? (
          <Box display="flex" justifyContent="center">
            <div ref={googleButtonRef} />
          </Box>
        ) : (
          <Button
            type="button"
            variant="contained"
            color="secondary"
            size={compact ? "medium" : "large"}
            disabled
            fullWidth
            sx={{ gap: "10px" }}
            title="Thiếu REACT_APP_GOOGLE_CLIENT_ID trong .env"
          >
            Continue with Google (chưa cấu hình)
          </Button>
        )}
      </Box>
    </>
  );
}
