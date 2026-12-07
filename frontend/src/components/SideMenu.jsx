import * as React from "react";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import PersonIcon from "@mui/icons-material/Person";
import ChatIcon from "@mui/icons-material/Chat";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import StorefrontIcon from "@mui/icons-material/Storefront";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import LockResetIcon from "@mui/icons-material/LockReset";
import { Link, useLocation } from "react-router-dom";
import { hasRole } from "../services/authenticationService";

function SideMenu() {
  const location = useLocation();

  const isActive = (path, hash) => {
    if (location.pathname !== path) return false;
    if (hash) return location.hash === hash;
    return !location.hash;
  };

  return (
    <>
      <Toolbar />
      <List>
        <ListItem key={"profile"} disablePadding>
          <ListItemButton component={Link} to="/profile" selected={isActive("/profile")}>
            <ListItemIcon>
              <PersonIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Thông tin cá nhân"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>
        <ListItem key={"chat"} disablePadding>
          <ListItemButton component={Link} to="/chat" selected={isActive("/chat")}>
            <ListItemIcon>
              <ChatIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Lịch sử trò truyện"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>
        <ListItem key={"roles"} disablePadding>
          <ListItemButton
            component={Link}
            to="/profile#roles-section"
            selected={isActive("/profile", "#roles-section")}
          >
            <ListItemIcon>
              <AssignmentIndIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Vai trò của bạn"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>
        <ListItem key={"change-password"} disablePadding>
          <ListItemButton
            component={Link}
            to="/profile#password-section"
            selected={isActive("/profile", "#password-section")}
          >
            <ListItemIcon>
              <LockResetIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Đổi mật khẩu"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>
      </List>
      <Divider />
      {(hasRole("ADMIN") || hasRole("GOVERNMENT") || hasRole("BUSINESS")) && (
        <>
          <List>
            {hasRole("ADMIN") && (
              <ListItem key={"admin"} disablePadding>
                <ListItemButton component={Link} to="/admin" selected={isActive("/admin")}>
                  <ListItemIcon>
                    <AdminPanelSettingsIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={"Quản trị"}
                    primaryTypographyProps={{ style: { fontWeight: "bold" } }}
                  />
                </ListItemButton>
              </ListItem>
            )}
            {hasRole("GOVERNMENT") && (
              <ListItem key={"government"} disablePadding>
                <ListItemButton component={Link} to="/government" selected={isActive("/government")}>
                  <ListItemIcon>
                    <AccountBalanceIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={"Quản lý du lịch địa phương"}
                    primaryTypographyProps={{ style: { fontWeight: "bold" } }}
                  />
                </ListItemButton>
              </ListItem>
            )}
            {hasRole("BUSINESS") && (
              <ListItem key={"business"} disablePadding>
                <ListItemButton component={Link} to="/business" selected={isActive("/business")}>
                  <ListItemIcon>
                    <StorefrontIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={"Quản lý doanh nghiệp"}
                    primaryTypographyProps={{ style: { fontWeight: "bold" } }}
                  />
                </ListItemButton>
              </ListItem>
            )}
          </List>
          <Divider />
        </>
      )}
    </>
  );
}

export default SideMenu;
