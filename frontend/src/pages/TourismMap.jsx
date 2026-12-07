import { AppBar, Box, Container, IconButton, Toolbar, Typography } from "@mui/material";
import { STICKY_BELOW_NAV } from "../components/SiteNavBar";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import "leaflet/dist/leaflet.css";
import VietnamTourismMap from "../components/TourismMap/VietnamTourismMap";
import useGoBack from "../hooks/useGoBack";

export default function TourismMap() {
  const goBack = useGoBack();

  return (
    <Box>
      <AppBar position="sticky" color="transparent" elevation={0} sx={{ bgcolor: "white", borderBottom: "1px solid #eee", ...STICKY_BELOW_NAV }}>
        <Toolbar>
          <IconButton onClick={goBack} sx={{ mr: 1 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Bản đồ du lịch Việt Nam
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography sx={{ color: "text.secondary", mb: 3 }}>
          Chọn một trong sáu vùng du lịch hoặc bấm trực tiếp vào tỉnh/thành trên bản đồ để xem
          thông tin và hình ảnh nổi bật của vùng.
        </Typography>
        <VietnamTourismMap />
      </Container>
    </Box>
  );
}
