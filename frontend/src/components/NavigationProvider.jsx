import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import DirectionsIcon from "@mui/icons-material/Directions";
import { isAuthenticated } from "../services/authenticationService";
import { getMyInfo } from "../services/userService";
import { TRAVEL_MODES, formatPlace, openDirections } from "../utils/navigation";

const NavigationContext = createContext({
  currentDestination: null,
  setCurrentDestination: () => {},
  openNavigation: () => {},
});

export const useNavigation = () => useContext(NavigationContext);

// Trang địa điểm gọi hook này để cho nút chỉ đường và chatbot biết địa điểm đang xem.
export function useCurrentDestination(destination) {
  const { setCurrentDestination } = useContext(NavigationContext);
  const name = destination?.name || "";
  const query = destination?.query || "";
  const lat = destination?.lat ?? null;
  const lng = destination?.lng ?? null;
  useEffect(() => {
    if (!name || !query) return undefined;
    setCurrentDestination({ name, query, lat, lng });
    return () => setCurrentDestination(null);
  }, [name, query, lat, lng, setCurrentDestination]);
}

// Hộp thoại chọn phương tiện + điểm xuất phát rồi mở Google Maps trong tab mới.
// Địa chỉ hồ sơ chỉ được đọc trong trình duyệt của chính người dùng; không gửi cho chatbot hay lưu lại.
function NavigationDialog({ destination, onClose }) {
  const open = Boolean(destination);
  const [mode, setMode] = useState("driving");
  const [origin, setOrigin] = useState("");
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileAddress, setProfileAddress] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    setMode("driving");
    setOrigin("");
    setProfileAddress("");
    if (!isAuthenticated()) return undefined;
    let cancelled = false;
    setLoadingProfile(true);
    getMyInfo()
      .then((response) => {
        const address = (response.data.result?.city || "").trim();
        if (cancelled) return;
        setProfileAddress(address);
        setOrigin(address);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, destination]);

  const handleOpen = () => {
    if (openDirections({ origin: origin.trim(), destination, mode })) onClose();
  };

  const destinationText = destination ? formatPlace(destination) : "";

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" sx={{ zIndex: 1400 }}>
      <DialogTitle sx={{ fontWeight: 700 }}>Chỉ đường đến {destination?.name}</DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 2 }}>Điểm đến: {destinationText}</Typography>

        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          color="primary"
          value={mode}
          onChange={(_, value) => value && setMode(value)}
          aria-label="Phương tiện di chuyển"
          sx={{ mb: 2, flexWrap: "wrap" }}
        >
          {TRAVEL_MODES.map((m) => (
            <ToggleButton key={m.value} value={m.value} sx={{ textTransform: "none" }}>
              {m.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        <TextField
          fullWidth
          size="small"
          label="Điểm xuất phát"
          placeholder="Nhập địa chỉ xuất phát"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          InputProps={{ endAdornment: loadingProfile ? <CircularProgress size={18} /> : null }}
        />
        {profileAddress && origin === profileAddress && (
          <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 0.5 }}>
            Lấy từ địa chỉ trong hồ sơ của bạn.
          </Typography>
        )}
        {!loadingProfile && !profileAddress && (
          <Alert severity="info" sx={{ mt: 1.5 }}>
            {isAuthenticated()
              ? "Hồ sơ của bạn chưa có địa chỉ. "
              : "Bạn chưa đăng nhập nên chưa có địa chỉ hồ sơ. "}
            Hãy nhập điểm xuất phát, hoặc để trống để Google Maps dùng vị trí hiện tại của bạn.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" startIcon={<DirectionsIcon />} onClick={handleOpen}>
          Mở Google Maps
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function NavigationProvider({ children }) {
  const [currentDestination, setCurrentDestination] = useState(null);
  const [dialogDestination, setDialogDestination] = useState(null);

  const openNavigation = useCallback((destination) => {
    if (destination && formatPlace(destination)) setDialogDestination(destination);
  }, []);
  const closeNavigation = useCallback(() => setDialogDestination(null), []);

  const value = useMemo(
    () => ({ currentDestination, setCurrentDestination, openNavigation }),
    [currentDestination, openNavigation]
  );

  return (
    <NavigationContext.Provider value={value}>
      {children}
      <NavigationDialog destination={dialogDestination} onClose={closeNavigation} />
    </NavigationContext.Provider>
  );
}
