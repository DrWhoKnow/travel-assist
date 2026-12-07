import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Typography,
  Snackbar,
  Alert,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { register, isAuthenticated } from "../services/authenticationService";
import { getErrorMessage } from "../utils/errorMessage";

export default function Register() {
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated()) {
      navigate("/");
    }
  }, [navigate]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [city, setCity] = useState("");
  const [dob, setDob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [snackBarOpen, setSnackBarOpen] = useState(false);
  const [snackBarMessage, setSnackBarMessage] = useState("");
  const [snackBarSeverity, setSnackBarSeverity] = useState("error");

  const handleCloseSnackBar = (event, reason) => {
    if (reason === "clickaway") return;
    setSnackBarOpen(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await register({
        username,
        password,
        email,
        firstName,
        lastName,
        city,
        dob: dob ? dob.format("YYYY-MM-DD") : null,
      });

      setSnackBarSeverity("success");
      setSnackBarMessage("Tạo tài khoản thành công! Đang chuyển tới trang đăng nhập...");
      setSnackBarOpen(true);
      setTimeout(() => navigate("/login"), 1500);
    } catch (error) {
      setSnackBarSeverity("error");
      setSnackBarMessage(getErrorMessage(error, "Tạo tài khoản thất bại. Vui lòng thử lại."));
      setSnackBarOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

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
          severity={snackBarSeverity}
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
        minHeight="100vh"
        bgcolor={"#f0f2f5"}
        py={4}
      >
        <Card sx={{ minWidth: 320, maxWidth: 480, boxShadow: 3, borderRadius: 3, padding: 4 }}>
          <CardContent>
            <Typography variant="h5" component="h1" gutterBottom>
              Tạo tài khoản
            </Typography>
            <Box
              component="form"
              display="flex"
              flexDirection="column"
              width="100%"
              onSubmit={handleSubmit}
            >
              <TextField
                label="Tên đăng nhập"
                variant="outlined"
                fullWidth
                margin="normal"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <TextField
                label="Mật khẩu"
                type="password"
                variant="outlined"
                fullWidth
                margin="normal"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <TextField
                label="Email"
                type="email"
                variant="outlined"
                fullWidth
                margin="normal"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Box display="flex" gap={2}>
                <TextField
                  label="Tên"
                  variant="outlined"
                  fullWidth
                  margin="normal"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <TextField
                  label="Họ"
                  variant="outlined"
                  fullWidth
                  margin="normal"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </Box>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  label="Ngày sinh"
                  value={dob}
                  onChange={(value) => setDob(value)}
                  slotProps={{ textField: { fullWidth: true, margin: "normal" } }}
                />
              </LocalizationProvider>
              <TextField
                label="Thành phố"
                variant="outlined"
                fullWidth
                margin="normal"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                fullWidth
                disabled={submitting}
                sx={{ mt: "15px", mb: "10px" }}
              >
                Tạo tài khoản
              </Button>
              <Button component={Link} to="/login" fullWidth>
                Đã có tài khoản? Đăng nhập
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </>
  );
}
