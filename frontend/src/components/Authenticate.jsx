import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, CircularProgress, Typography } from "@mui/material";
import { logInWithGoogle } from "../services/authenticationService";

export default function Authenticate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;
    const credential = searchParams.get("credential") || searchParams.get("id_token");

    if (!credential) {
      setError("Không nhận được thông tin xác thực từ Google. Vui lòng đăng nhập lại.");
      return () => {
        isActive = false;
      };
    }

    logInWithGoogle(credential)
      .then(() => {
        if (isActive) navigate("/", { replace: true });
      })
      .catch(() => {
        if (isActive) {
          setError("Đăng nhập Google thất bại. Vui lòng thử lại.");
        }
      });

    return () => {
      isActive = false;
    };
  }, [navigate, searchParams]);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        px: 2,
      }}
    >
      {error ? (
        <>
          <Alert severity="error">{error}</Alert>
          <Button variant="contained" onClick={() => navigate("/login", { replace: true })}>
            Quay lại đăng nhập
          </Button>
        </>
      ) : (
        <>
          <CircularProgress />
          <Typography>Đang xác thực với Google...</Typography>
        </>
      )}
    </Box>
  );
}
