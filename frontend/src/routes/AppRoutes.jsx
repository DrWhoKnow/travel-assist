import { BrowserRouter as Router, Route, Routes, useLocation } from "react-router-dom";
import SiteNavBar from "../components/SiteNavBar";
import { NavigationProvider } from "../components/NavigationProvider";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Landing from "../pages/Landing";
import Home from "../pages/Home";
import Profile from "../pages/Profile";
import Chat from "../pages/Chat";
import Destinations from "../pages/Destinations";
import DestinationDetail from "../pages/DestinationDetail";
import TourismMap from "../pages/TourismMap";
import ProvinceGuide from "../pages/ProvinceGuide";
import SpotlightGuide from "../pages/SpotlightGuide";
import Authenticate from "../components/Authenticate";
import RequireRole from "../components/RequireRole";
import AdminDashboard from "../pages/admin/AdminDashboard";
import GovernmentDashboard from "../pages/government/GovernmentDashboard";
import BusinessDashboard from "../pages/business/BusinessDashboard";

// Thanh Travel Assistant luôn hiện, trừ: trang chủ (có thanh riêng), khu vực cài đặt/tài khoản (/profile, /chat, /feed
// dùng Scene với thanh riêng) và các trang đăng nhập/đăng ký.
const NAV_HIDDEN_PREFIXES = ["/profile", "/chat", "/feed", "/login", "/register", "/authenticate"];

function GlobalNav() {
  const { pathname } = useLocation();
  const hidden = pathname === "/" || NAV_HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));
  return hidden ? null : <SiteNavBar />;
}

const AppRoutes = () => {
  return (
    <Router>
      <NavigationProvider>
      <GlobalNav />
      <Routes>
        {" "}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/authenticate" element={<Authenticate />} />
        <Route path="/register" element={<Register />} />
        <Route path="/feed" element={<Home />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/:destinationId" element={<DestinationDetail />} />
        <Route path="/tourism-map" element={<TourismMap />} />
        <Route path="/provinces/:provinceName" element={<ProvinceGuide />} />
        <Route path="/provinces/:provinceName/:spotSlug" element={<SpotlightGuide />} />
        <Route
          path="/admin"
          element={
            <RequireRole role="ADMIN">
              <AdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/government"
          element={
            <RequireRole role="GOVERNMENT">
              <GovernmentDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/business"
          element={
            <RequireRole role="BUSINESS">
              <BusinessDashboard />
            </RequireRole>
          }
        />
      </Routes>
      </NavigationProvider>
    </Router>
  );
};

export default AppRoutes;
