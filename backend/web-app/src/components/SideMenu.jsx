import * as React from "react";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import HomeIcon from "@mui/icons-material/Home";
import PeopleIcon from "@mui/icons-material/People";
import GroupsIcon from "@mui/icons-material/Groups";
import ChatIcon from "@mui/icons-material/Chat";
import ExploreIcon from "@mui/icons-material/Explore";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { Link } from "react-router-dom";
import { hasRole } from "../services/authenticationService";

function SideMenu() {
  return (
    <>
      <Toolbar />
      <List>
        <ListItem key={"home"} disablePadding>
          <ListItemButton component={Link} to="/feed">
            <ListItemIcon>
              <HomeIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Home"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>
        <ListItem key={"friends"} disablePadding>
          <ListItemButton>
            <ListItemIcon>
              <PeopleIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Friends"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>{" "}
        <ListItem key={"groups"} disablePadding>
          <ListItemButton>
            <ListItemIcon>
              <GroupsIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Groups"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>
        <ListItem key={"chat"} disablePadding>
          <ListItemButton component={Link} to="/chat">
            <ListItemIcon>
              <ChatIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Chat"}
              primaryTypographyProps={{ style: { fontWeight: "bold" } }}
            />
          </ListItemButton>
        </ListItem>
        <ListItem key={"destinations"} disablePadding>
          <ListItemButton component={Link} to="/destinations">
            <ListItemIcon>
              <ExploreIcon />
            </ListItemIcon>
            <ListItemText
              primary={"Điểm đến"}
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
                <ListItemButton component={Link} to="/admin">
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
                <ListItemButton component={Link} to="/government">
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
                <ListItemButton component={Link} to="/business">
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
