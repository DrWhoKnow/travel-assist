import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  TextField,
  Typography,
  Snackbar,
  Alert,
} from "@mui/material";

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  logIn,
  logInWithGoogle,
  isAuthenticated,
} from "../services/authenticationService";
import { getErrorMessage } from "../utils/errorMessage";

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID?.trim();

export default function Login() {
  const navigate = useNavigate();
  const googleButtonRef = useRef(null);

  const handleCloseSnackBar = (event, reason) => {
    if (reason === "clickaway") {
      return;
    }

    setSnackBarOpen(false);
  };

  useEffect(() => {
    if (isAuthenticated()) {
      navigate("/");
    }
  }, [navigate]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [snackBarOpen, setSnackBarOpen] = useState(false);
  const [snackBarMessage, setSnackBarMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      const response = await logIn(username, password);
      console.log("Response body:", response.data);
      navigate("/");
    } catch (error) {
      setSnackBarMessage(getErrorMessage(error, "Đăng nhập thất bại. Vui lòng thử lại."));
      setSnackBarOpen(true);
    }
  };

  const handleGoogleCredential = async (credentialResponse) => {
    try {
      await logInWithGoogle(credentialResponse.credential);
      navigate("/");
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
          width: 320,
        });
      }
    };
    renderGoogleButton();
    interval = setInterval(renderGoogleButton, 100);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <>
      <Snackbar
        open={snackBarOpen}
        onClose={handleCloseSnackBar}
        autoHideDuration={6000}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseSnackBar}
          severity="error"
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snackBarMessage}
        </Alert>
      </Snackbar>
      <Box
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        height="100vh"
        bgcolor={"#f0f2f5"}
      >
        <Card
          sx={{
            minWidth: 300,
            maxWidth: 400,
            boxShadow: 3,
            borderRadius: 3,
            padding: 4,
          }}
        >
          <CardContent>
            <Typography variant="h5" component="h1" gutterBottom>
              Welcome to Travel Assist
            </Typography>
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
                label="Username"
                variant="outlined"
                fullWidth
                margin="normal"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <TextField
                label="Password"
                type="password"
                variant="outlined"
                fullWidth
                margin="normal"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                fullWidth
                sx={{
                  mt: "15px",
                  mb: "25px",
                }}
              >
                Login
              </Button>
              <Divider></Divider>
            </Box>

            <Box display="flex" flexDirection="column" width="100%" gap="25px">
              {GOOGLE_CLIENT_ID ? (
                <Box display="flex" justifyContent="center">
                  <div ref={googleButtonRef} />
                </Box>
              ) : (
                <Button
                  type="button"
                  variant="contained"
                  color="secondary"
                  size="large"
                  disabled
                  fullWidth
                  sx={{ gap: "10px" }}
                  title="Thiếu REACT_APP_GOOGLE_CLIENT_ID trong .env"
                >
                  Continue with Google (chưa cấu hình)
                </Button>
              )}
              <Button
                type="button"
                variant="contained"
                color="success"
                size="large"
                onClick={() => navigate("/register")}
              >
                Create an account
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </>
  );
}
