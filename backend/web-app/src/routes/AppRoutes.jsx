import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Landing from "../pages/Landing";
import Home from "../pages/Home";
import Profile from "../pages/Profile";
import Chat from "../pages/Chat";
import Destinations from "../pages/Destinations";
import DestinationDetail from "../pages/DestinationDetail";
import Authenticate from "../components/Authenticate";
import RequireRole from "../components/RequireRole";
import AdminDashboard from "../pages/admin/AdminDashboard";
import GovernmentDashboard from "../pages/government/GovernmentDashboard";
import BusinessDashboard from "../pages/business/BusinessDashboard";

const AppRoutes = () => {
  return (
    <Router>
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
    </Router>
  );
};

export default AppRoutes;
