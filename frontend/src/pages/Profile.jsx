import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  Card,
  CircularProgress,
  Typography,
  Avatar,
  Chip,
  Divider,
  MenuItem,
  Select,
  Stack,
  TextField,
  Button,
  Snackbar,
  Alert,
  Tooltip,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import dayjs from "dayjs";
import {
  getMyInfo,
  updateProfile,
  uploadAvatar,
  changePassword,
} from "../services/userService";
import { isAuthenticated, logOut, getRoles } from "../services/authenticationService";
import { createRoleUpgradeRequest, getMyRoleUpgradeRequests } from "../services/adminService";
import { getErrorMessage } from "../utils/errorMessage";
import Scene from "./Scene";

const REQUEST_STATUS_LABEL = {
  PENDING: "Đang chờ duyệt",
  APPROVED: "Đã chấp thuận",
  REJECTED: "Đã từ chối",
};

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();
  const [userDetails, setUserDetails] = useState({});
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [dob, setDob] = useState(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("success");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const roles = getRoles();
  const [requestedRole, setRequestedRole] = useState("BUSINESS");
  const [requestNote, setRequestNote] = useState("");
  const [myRequests, setMyRequests] = useState([]);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const loadMyRequests = () => {
    getMyRoleUpgradeRequests()
      .then((response) => setMyRequests(response.data.result))
      .catch(() => setMyRequests([]));
  };

  const handleSubmitUpgradeRequest = async () => {
    setSubmittingRequest(true);
    try {
      await createRoleUpgradeRequest(requestedRole, requestNote);
      setSnackbarMessage("Đã gửi yêu cầu nâng cấp vai trò, chờ quản trị viên duyệt.");
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
      setRequestNote("");
      loadMyRequests();
    } catch (error) {
      setSnackbarMessage(
        error.response?.data?.message || "Không gửi được yêu cầu (có thể đã có yêu cầu đang chờ)."
      );
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setSubmittingRequest(false);
    }
  };

  const getUserDetails = async () => {
    try {
      const response = await getMyInfo();
      const data = response.data;

      setUserDetails(data.result);
      // Initialize form fields with current values
      setFirstName(data.result.firstName || "");
      setLastName(data.result.lastName || "");
      setEmail(data.result.email || "");
      setCity(data.result.city || "");
      setDob(data.result.dob ? dayjs(data.result.dob) : null);
    } catch (error) {
      if (error.response?.status === 401) {
        logOut();
        navigate("/login");
      }
    }
  };

  const handleUpdate = async () => {
    try {
      // Prepare the data for update
      const profileData = {
        firstName,
        lastName,
        email,
        city,
        dob: dob ? dob.format("YYYY-MM-DD") : null,
      };

      await updateProfile(profileData);

      const updatedDetails = {
        ...userDetails,
        ...profileData,
      };

      setUserDetails(updatedDetails);

      // Show success message
      setSnackbarMessage("Profile updated successfully!");
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
    } catch (error) {
      console.error("Error updating profile:", error);

      // Show error message
      setSnackbarMessage("Failed to update profile. Please try again.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword) {
      setSnackbarSeverity("error");
      setSnackbarMessage("Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới.");
      setSnackbarOpen(true);
      return;
    }
    if (newPassword.length < 6) {
      setSnackbarSeverity("error");
      setSnackbarMessage("Mật khẩu mới phải có ít nhất 6 ký tự.");
      setSnackbarOpen(true);
      return;
    }
    if (newPassword !== confirmPassword) {
      setSnackbarSeverity("error");
      setSnackbarMessage("Mật khẩu xác nhận không khớp.");
      setSnackbarOpen(true);
      return;
    }

    setChangingPassword(true);
    try {
      await changePassword(oldPassword, newPassword);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSnackbarSeverity("success");
      setSnackbarMessage("Đổi mật khẩu thành công!");
      setSnackbarOpen(true);
    } catch (error) {
      setSnackbarSeverity("error");
      setSnackbarMessage(getErrorMessage(error, "Không đổi được mật khẩu. Vui lòng kiểm tra lại mật khẩu cũ."));
      setSnackbarOpen(true);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current.click();
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files[0];

    if (!file) return;

    // Validate file type
    if (!file.type.match("image.*")) {
      setSnackbarMessage("Please select an image file");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
      return;
    }

    try {
      setUploading(true);

      // Create FormData object
      const formData = new FormData();
      formData.append("file", file);

      // Upload the image
      const response = await uploadAvatar(formData);

      // For demo purposes, create a local URL for the image
      const imageUrl = response.data.result.avatar;

      // Update user details with the new avatar URL
      setUserDetails({
        ...userDetails,
        avatar: imageUrl,
      });

      // Notify other components (e.g. Header) to refresh the avatar they display
      window.dispatchEvent(new Event("avatar-updated"));

      // Success message
      setSnackbarMessage("Avatar updated successfully!");
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
    } catch (error) {
      console.error("Error uploading avatar:", error);
      setSnackbarMessage("Failed to upload avatar. Please try again.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setUploading(false);
    }
  };

  const handleSnackbarClose = (event, reason) => {
    if (reason === "clickaway") {
      return;
    }
    setSnackbarOpen(false);
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
    } else {
      getUserDetails();
      loadMyRequests();
    }
  }, [navigate]);

  const showRoles = location.hash === "#roles-section";
  const showPassword = location.hash === "#password-section";
  const showMainInfo = !showRoles && !showPassword;

  return (
    <Scene>
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          onClose={handleSnackbarClose}
          severity={snackbarSeverity}
          sx={{ width: "100%" }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>

      {userDetails && showMainInfo ? (
        <Card
          sx={{
            minWidth: 350,
            maxWidth: 500,
            boxShadow: 3,
            borderRadius: 2,
            padding: 4,
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              width: "100%",
              gap: "10px",
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: "100%",
                gap: "20px",
                mb: "30px",
              }}
            >
              <Tooltip title="Click to upload a profile picture">
                <Box sx={{ position: "relative" }}>
                  <Avatar
                    src={userDetails.avatar}
                    sx={{
                      width: 120,
                      height: 120,
                      fontSize: 48,
                      bgcolor: "#1976d2",
                      cursor: "pointer",
                      transition: "opacity 0.3s",
                      "&:hover": {
                        opacity: 0.8,
                      },
                    }}
                    onClick={handleAvatarClick}
                  >
                    {userDetails.firstName?.[0]}
                    {userDetails.lastName?.[0]}
                  </Avatar>
                  <Box
                    sx={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: 0,
                      transition: "opacity 0.3s",
                      borderRadius: "50%",
                      backgroundColor: "rgba(0, 0, 0, 0.4)",
                      "&:hover": {
                        opacity: 1,
                      },
                      cursor: "pointer",
                    }}
                    onClick={handleAvatarClick}
                  >
                    <PhotoCameraIcon sx={{ color: "white", fontSize: 36 }} />
                  </Box>
                  {uploading && (
                    <Box
                      sx={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: "50%",
                        backgroundColor: "rgba(0, 0, 0, 0.4)",
                      }}
                    >
                      <CircularProgress size={36} sx={{ color: "white" }} />
                    </Box>
                  )}
                </Box>
              </Tooltip>
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                style={{ display: "none" }}
                onChange={handleFileSelect}
              />
              <Typography
                sx={{
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                {userDetails.username}
              </Typography>
              <Divider sx={{ width: "100%", mb: "10px" }} />
            </Box>
            <Typography
              sx={{
                fontSize: 18,
                mb: "20px",
              }}
            >
              Welcome back, {userDetails.username} !
            </Typography>
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                First Name
              </Typography>
              <TextField
                size="small"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                sx={{ width: "60%" }}
              />
            </Box>
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                Last Name
              </Typography>
              <TextField
                size="small"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                sx={{ width: "60%" }}
              />
            </Box>
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                Email
              </Typography>
              <TextField
                size="small"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                sx={{ width: "60%" }}
                type="email"
              />
            </Box>
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                City
              </Typography>
              <TextField
                size="small"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                sx={{ width: "60%" }}
              />
            </Box>
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                Date of birth
              </Typography>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  value={dob}
                  onChange={(newValue) => setDob(newValue)}
                  slotProps={{ textField: { size: "small" } }}
                  sx={{ width: "60%" }}
                />
              </LocalizationProvider>
            </Box>
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                width: "100%",
                mt: 3,
              }}
            >
              <Button
                variant="contained"
                color="primary"
                onClick={handleUpdate}
                sx={{ px: 4 }}
              >
                Update Profile
              </Button>
            </Box>
          </Box>
        </Card>
      ) : null}

      {userDetails && showRoles && (
        <Card id="roles-section" sx={{ minWidth: 350, maxWidth: 500, boxShadow: 3, borderRadius: 2, padding: 3 }}>
          <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Vai trò của bạn</Typography>
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap", gap: 1 }}>
            {roles.length === 0 ? (
              <Chip label="USER" size="small" />
            ) : (
              roles.map((r) => <Chip key={r} label={r} size="small" color={r === "ADMIN" ? "error" : "primary"} />)
            )}
          </Stack>

          {!roles.includes("BUSINESS") && !roles.includes("GOVERNMENT") && !roles.includes("ADMIN") && (
            <>
              <Divider sx={{ mb: 2 }} />
              <Typography sx={{ fontWeight: 600, mb: 1, fontSize: 14 }}>
                Xin nâng cấp vai trò (cần quản trị viên duyệt)
              </Typography>
              <Stack spacing={1.5}>
                <Select
                  size="small"
                  value={requestedRole}
                  onChange={(e) => setRequestedRole(e.target.value)}
                >
                  <MenuItem value="BUSINESS">BUSINESS — Doanh nghiệp du lịch</MenuItem>
                  <MenuItem value="GOVERNMENT">GOVERNMENT — Cơ quan quản lý du lịch</MenuItem>
                </Select>
                <TextField
                  size="small"
                  multiline
                  minRows={2}
                  placeholder="Thông tin xác minh (tên doanh nghiệp/cơ quan, giấy phép, v.v.)"
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                />
                <Button
                  variant="contained"
                  disabled={submittingRequest}
                  onClick={handleSubmitUpgradeRequest}
                >
                  Gửi yêu cầu
                </Button>
              </Stack>
            </>
          )}

          {myRequests.length > 0 && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography sx={{ fontWeight: 600, mb: 1, fontSize: 14 }}>
                Yêu cầu của bạn
              </Typography>
              <Stack spacing={1}>
                {myRequests.map((r) => (
                  <Box
                    key={r.id}
                    sx={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}
                  >
                    <span>{r.requestedRole}</span>
                    <span>{REQUEST_STATUS_LABEL[r.status] || r.status}</span>
                  </Box>
                ))}
              </Stack>
            </>
          )}
        </Card>
      )}

      {userDetails && showPassword && (
        <Card id="password-section" sx={{ minWidth: 350, maxWidth: 500, boxShadow: 3, borderRadius: 2, padding: 3 }}>
          <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Đổi mật khẩu</Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <TextField
              label="Mật khẩu cũ"
              type="password"
              size="small"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              fullWidth
            />
            <TextField
              label="Mật khẩu mới"
              type="password"
              size="small"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              fullWidth
            />
            <TextField
              label="Xác nhận mật khẩu mới"
              type="password"
              size="small"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              fullWidth
            />
            <Button
              variant="contained"
              color="primary"
              onClick={handleChangePassword}
              disabled={changingPassword}
              sx={{ alignSelf: "flex-start" }}
            >
              Đổi mật khẩu
            </Button>
          </Box>
        </Card>
      )}

      {!userDetails && (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: "30px",
            justifyContent: "center",
            alignItems: "center",
            height: "100vh",
          }}
        >
          <CircularProgress></CircularProgress>
          <Typography>Loading ...</Typography>
        </Box>
      )}
    </Scene>
  );
}
