import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Button,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import SettingsIcon from "@mui/icons-material/Settings";
import LogoutIcon from "@mui/icons-material/Logout";
import { isAuthenticated, logOut } from "../services/authenticationService";
import { getMyInfo } from "../services/userService";

// Thanh tiêu đề riêng của từng trang dính ngay dưới thanh Travel Assistant khi cuộn (chiều cao toolbar MUI: 56/64px).
export const STICKY_BELOW_NAV = {
  top: { xs: 56, sm: 64 },
  zIndex: (theme) => theme.zIndex.appBar - 1,
};

// Thanh menu "Travel Assistant" dùng chung (logo, Xếp hạng, tài khoản/đăng nhập).
export default function SiteNavBar({ position = "sticky" }) {
  const navigate = useNavigate();
  const authenticated = isAuthenticated();
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [accountMenuAnchor, setAccountMenuAnchor] = useState(null);

  useEffect(() => {
    if (!authenticated) return;
    getMyInfo()
      .then((response) => setAvatarUrl(response.data.result.avatar || null))
      .catch(() => setAvatarUrl(null));
  }, [authenticated]);

  const closeMenu = () => setAccountMenuAnchor(null);

  return (
    <AppBar position={position} color="transparent" elevation={0} sx={{ bgcolor: "rgba(250,248,243,0.82)", backdropFilter: "saturate(180%) blur(14px)", borderBottom: "1px solid rgba(14,34,38,0.08)" }}>
      <Toolbar sx={{ justifyContent: "space-between", px: { xs: 1, sm: 3 }, gap: 0.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" onClick={() => navigate("/")} sx={{ cursor: "pointer" }}>
          <Avatar src="/logo/vietnamDigitalTourism.png" alt="Travel Assistant" sx={{ bgcolor: "white" }} />
          <Typography variant="h6" sx={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: { xs: "0.88rem", sm: "1.3rem" }, whiteSpace: "nowrap", letterSpacing: "-0.01em", color: "primary.dark" }}>
            Travel Assistant
          </Typography>
        </Stack>

        <Stack direction="row" spacing={{ xs: 0.5, sm: 1.5 }} alignItems="center">
          <Button sx={{ whiteSpace: "nowrap", minWidth: 0 }} onClick={() => navigate("/destinations")}>Xếp hạng</Button>
          {authenticated ? (
            <>
              <IconButton
                onClick={(event) => setAccountMenuAnchor(event.currentTarget)}
                aria-controls={accountMenuAnchor ? "account-menu" : undefined}
                aria-haspopup="true"
                aria-expanded={Boolean(accountMenuAnchor)}
                sx={{ p: 0.5 }}
              >
                <Avatar src={avatarUrl || undefined} sx={{ width: 40, height: 40 }} />
              </IconButton>
              <Menu
                id="account-menu"
                anchorEl={accountMenuAnchor}
                open={Boolean(accountMenuAnchor)}
                onClose={closeMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{ paper: { elevation: 3, sx: { mt: 1, minWidth: 180, borderRadius: 2 } } }}
              >
                <MenuItem
                  onClick={() => {
                    closeMenu();
                    navigate("/profile");
                  }}
                >
                  <ListItemIcon>
                    <SettingsIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>Cài đặt</ListItemText>
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    closeMenu();
                    logOut();
                    navigate("/");
                  }}
                >
                  <ListItemIcon>
                    <LogoutIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>Đăng xuất</ListItemText>
                </MenuItem>
              </Menu>
            </>
          ) : (
            <Button variant="contained" sx={{ whiteSpace: "nowrap", px: { xs: 1.75, sm: 2.5 } }} onClick={() => navigate("/login")}>
              Đăng nhập
            </Button>
          )}
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
