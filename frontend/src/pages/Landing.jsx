import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  Grid,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import BoltIcon from "@mui/icons-material/Bolt";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import SavingsIcon from "@mui/icons-material/Savings";
import CloseIcon from "@mui/icons-material/Close";
import SettingsIcon from "@mui/icons-material/Settings";
import LogoutIcon from "@mui/icons-material/Logout";
import { isAuthenticated, logOut } from "../services/authenticationService";
import { getMyInfo } from "../services/userService";
import { getRanking, getDestination, getGuideRatingAverages } from "../services/searchService";
import RatingSummary from "../components/RatingSummary";
import ChatbotWidget from "../components/ChatbotWidget";
import VietnamTourismMap from "../components/TourismMap/VietnamTourismMap";
import { SUB_DESTINATIONS } from "../data/subDestinations";
import { PROVINCE_LIST } from "../data/provinceList";
import { getProvinceImage } from "../utils/provinceImages";
import "leaflet/dist/leaflet.css";

// Bỏ dấu tiếng Việt + chữ thường, dùng để so khớp tên địa danh/tỉnh khi tìm kiếm không phân biệt dấu
const normalizeForSearch = (text) =>
  (text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

// Chiều cao mặc định của AppBar/Toolbar ở MUI trên màn hình desktop (banner chỉ hiện từ "lg" trở lên)
const APPBAR_HEIGHT = 64;

const FEATURES = [
  {
    icon: <AutoAwesomeIcon color="primary" fontSize="large" />,
    title: "Gợi ý bằng AI",
    description: "Trợ lý AI gợi ý lịch trình theo sở thích, ngân sách và thời gian của bạn.",
  },
  {
    icon: <BoltIcon color="primary" fontSize="large" />,
    title: "Đặt chuyến nhanh",
    description: "Tìm và đặt tour, khách sạn chỉ trong vài bước đơn giản.",
  },
  {
    icon: <SupportAgentIcon color="primary" fontSize="large" />,
    title: "Hỗ trợ 24/7",
    description: "Chat trực tiếp với trợ lý du lịch AI để được hỗ trợ bất cứ lúc nào.",
  },
  {
    icon: <SavingsIcon color="primary" fontSize="large" />,
    title: "Giá tốt nhất",
    description: "Cập nhật ưu đãi mới nhất từ các đối tác du lịch uy tín.",
  },
];

// Ảnh quảng cáo dùng cho 2 khung cố định 2 bên trang.
const AD_IMAGES = [
  "/ad_image/084006_du-lich-viet-nam-ngam-non-nuoc-huu-tinh-trang-an-khi-vao-xuan.jpg",
  "/ad_image/123_OWFC.jpg",
  "/ad_image/anh-mo-ta.jpg",
  "/ad_image/images.jpg",
];

// Chọn ngẫu nhiên 2 ảnh khác nhau trong AD_IMAGES cho 2 bên trái/phải.
function pickDistinctAdPair(exclude) {
  if (AD_IMAGES.length < 2) return [AD_IMAGES[0], AD_IMAGES[0]];
  let left;
  let right;
  do {
    left = AD_IMAGES[Math.floor(Math.random() * AD_IMAGES.length)];
    right = AD_IMAGES[Math.floor(Math.random() * AD_IMAGES.length)];
  } while (
    left === right ||
    (exclude && left === exclude[0] && right === exclude[1])
  );
  return [left, right];
}

// Khung ảnh cố định ở 1 bên trang, tự đổi ngẫu nhiên ảnh quảng cáo khác sau mỗi 5 giây;
// 2 bên luôn khác ảnh nhau tại 1 thời điểm.
function SideBanner({ src, side }) {
  if (!src) return null;

  return (
    <Box
      sx={{
        display: { xs: "none", lg: "flex" },
        alignItems: "center",
        justifyContent: "center",
        position: "fixed",
        [side]: 0,
        top: APPBAR_HEIGHT,
        height: `calc(100vh - ${APPBAR_HEIGHT}px)`,
        width: 160,
        overflow: "hidden",
        boxShadow: 3,
        zIndex: 5,
        bgcolor: "#F1EDE3",
      }}
    >
      <Box
        component="img"
        key={src}
        src={src}
        alt=""
        onError={(e) => {
          e.target.style.display = "none";
        }}
        sx={{
          width: "100%",
          height: "100%",
          objectFit: "fill",
          animation: "sideBannerFade 0.6s ease",
          "@keyframes sideBannerFade": {
            from: { opacity: 0 },
            to: { opacity: 1 },
          },
        }}
      />
    </Box>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const authenticated = isAuthenticated();
  const [destinations, setDestinations] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null); // null = chưa tìm; [] = tìm rồi nhưng không khớp
  const [searching, setSearching] = useState(false);
  const [lastQuery, setLastQuery] = useState("");
  const chatbotRef = useRef(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [accountMenuAnchor, setAccountMenuAnchor] = useState(null);

  const handleSearch = async () => {
    const query = searchQuery.trim();
    if (!query) return;

    setLastQuery(query);
    const normalizedQuery = normalizeForSearch(query);
    const matches = destinations.filter(
      (d) =>
        normalizeForSearch(d.name).includes(normalizedQuery) ||
        normalizeForSearch(d.province).includes(normalizedQuery)
    );

    if (matches.length === 0) {
      // Không khớp địa danh nào có sẵn trong hệ thống -> giữ hành vi cũ, hỏi trợ lý AI
      chatbotRef.current?.askAbout(`Tôi muốn đi ${query}`);
      setSearchResults([]);
      setSearchQuery("");
      return;
    }

    setSearching(true);
    try {
      // Lấy bài viết đầy đủ (article) cho tối đa 3 địa danh khớp đầu tiên
      const detailed = await Promise.all(
        matches.slice(0, 3).map((d) => getDestination(d.id).then((res) => res.data.result))
      );
      setSearchResults(detailed);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleLogout = () => {
    setAccountMenuAnchor(null);
    logOut();
    navigate("/");
  };

  const handleOpenAccountMenu = (event) => setAccountMenuAnchor(event.currentTarget);
  const handleCloseAccountMenu = () => setAccountMenuAnchor(null);
  const handleGoToSettings = () => {
    setAccountMenuAnchor(null);
    navigate("/profile");
  };

  useEffect(() => {
    getRanking()
      .then((response) => setDestinations(response.data.result))
      .catch(() => setDestinations([]));
  }, []);

  // "Điểm đến nổi bật" trên trang chủ lấy đúng nguồn dữ liệu với trang /destinations
  // (SUB_DESTINATIONS tĩnh + điểm đánh giá GuideRating), không gọi Destination backend cũ.
  useEffect(() => {
    getGuideRatingAverages()
      .then((response) => {
        const byKey = {};
        (response.data.result || []).forEach((entry) => {
          byKey[entry.guideKey] = entry;
        });

        const provinceEntries = PROVINCE_LIST.map((province) => {
          const avg = byKey[`province:${province}`];
          return {
            path: `/provinces/${encodeURIComponent(province)}`,
            name: province,
            subtitle: "Tỉnh/thành",
            image: getProvinceImage(province),
            averageRating: avg?.averageRating || 0,
            ratingCount: avg?.ratingCount || 0,
          };
        });

        const spotEntries = Object.entries(SUB_DESTINATIONS).flatMap(([province, spots]) =>
          spots.map((spot) => {
            const avg = byKey[`spot:${province}/${spot.slug}`];
            return {
              path: `/provinces/${encodeURIComponent(province)}/${encodeURIComponent(spot.slug)}`,
              name: spot.name,
              subtitle: province,
              image: spot.image,
              averageRating: avg?.averageRating || 0,
              ratingCount: avg?.ratingCount || 0,
            };
          })
        );

        const allPlaces = [...provinceEntries, ...spotEntries];
        allPlaces.sort((a, b) => b.ratingCount - a.ratingCount || b.averageRating - a.averageRating);
        setFeaturedSpots(allPlaces.slice(0, 6));
      })
      .catch(() => setFeaturedSpots([]))
      .finally(() => setLoadingFeatured(false));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    getMyInfo()
      .then((response) => setAvatarUrl(response.data.result.avatar || null))
      .catch(() => setAvatarUrl(null));
  }, [authenticated]);

  const [featuredSpots, setFeaturedSpots] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [adPair, setAdPair] = useState(() => pickDistinctAdPair(null));

  useEffect(() => {
    const interval = setInterval(() => {
      setAdPair((prev) => pickDistinctAdPair(prev));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Box>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: "rgba(250,248,243,0.82)", backdropFilter: "saturate(180%) blur(14px)", borderBottom: "1px solid rgba(14,34,38,0.08)" }}
      >
        <Toolbar sx={{ justifyContent: "space-between", px: { xs: 1, sm: 3 }, gap: 0.5 }}>
          <Stack direction="row" spacing={1} alignItems="center">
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
                  onClick={handleOpenAccountMenu}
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
                  onClose={handleCloseAccountMenu}
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  transformOrigin={{ vertical: "top", horizontal: "right" }}
                  slotProps={{ paper: { elevation: 3, sx: { mt: 1, minWidth: 180, borderRadius: 2 } } }}
                >
                  <MenuItem onClick={handleGoToSettings}>
                    <ListItemIcon>
                      <SettingsIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Cài đặt</ListItemText>
                  </MenuItem>
                  <MenuItem onClick={handleLogout}>
                    <ListItemIcon>
                      <LogoutIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Đăng xuất</ListItemText>
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button variant="contained" sx={{ whiteSpace: "nowrap", px: { xs: 1.75, sm: 2.5 } }} onClick={() => navigate("/login")}>
                  Đăng nhập
                </Button>
              </>
            )}
          </Stack>
        </Toolbar>
      </AppBar>

      <Box sx={{ position: "relative" }}>
        <SideBanner src={adPair[0]} side="left" />
        <SideBanner src={adPair[1]} side="right" />

      <Box
        sx={{
          position: "relative",
          backgroundImage: 'url("/hoa_sen.jpg")',
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "white",
          pt: { xs: 9, md: 15 },
          pb: { xs: 16, md: 22 },
          "&::before": {
            content: '""',
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(8,38,40,0.55) 0%, rgba(10,74,69,0.72) 60%, rgba(14,34,38,0.92) 100%)",
          },
        }}
      >
        <Container maxWidth="md" sx={{ position: "relative", zIndex: 1 }}>
          <Stack spacing={2.5} alignItems="center" textAlign="center">
            <Chip
              icon={<AutoAwesomeIcon sx={{ color: "#ffd54f !important" }} />}
              label="Khám phá Việt Nam cùng AI"
              sx={{
                bgcolor: "rgba(255,255,255,0.12)",
                color: "white",
                fontWeight: 600,
                letterSpacing: 0.3,
                px: 1,
                border: "1px solid rgba(255,255,255,0.3)",
                backdropFilter: "blur(4px)",
              }}
            />
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: "2.4rem", sm: "3.4rem", md: "4.4rem" },
                lineHeight: 1.08,
                color: "#ffffff",
                textShadow: "0 2px 24px rgba(0,0,0,0.35)",
                textWrap: "balance",
              }}
            >
              Chuyến đi trong mơ,
              <br />
              chỉ cách{" "}
              <Box component="span" sx={{ fontStyle: "italic", color: "#F2A541" }}>
                một tin nhắn
              </Box>
            </Typography>
            <Box
              sx={{
                width: 72,
                height: 4,
                borderRadius: 2,
                background: "linear-gradient(90deg, #F2A541, #E4572E)",
              }}
            />
            <Typography
              variant="h6"
              sx={{
                opacity: 0.92,
                fontWeight: 400,
                lineHeight: 1.7,
                maxWidth: 580,
                textShadow: "0 1px 8px rgba(0,0,0,0.3)",
              }}
            >
              Travel Assist giúp bạn lên kế hoạch, tìm điểm đến và đặt chuyến đi
              nhanh chóng — cùng trợ lý AI luôn sẵn sàng tư vấn.
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ mt: { xs: -10, md: -12 } }}>
        <Card sx={{ borderRadius: 4, p: { xs: 1.5, md: 2 }, boxShadow: "0 24px 60px rgba(8,38,40,0.28)" }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              fullWidth
              placeholder="Bạn muốn đi đâu? (Đà Lạt, Phú Quốc, Hội An...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              sx={{
                "& .MuiOutlinedInput-root": {
                  bgcolor: "#F4F1EA",
                  "& fieldset": { borderColor: "transparent" },
                },
              }}
            />
            <Button
              variant="contained"
              size="large"
              startIcon={searching ? <CircularProgress size={18} color="inherit" /> : <SearchIcon />}
              sx={{ whiteSpace: "nowrap" }}
              onClick={handleSearch}
              disabled={searching}
            >
              Tìm kiếm
            </Button>
          </Stack>
        </Card>

        {searchResults && searchResults.length > 0 && (
          <Stack spacing={2} sx={{ mt: 3 }}>
            {searchResults.map((result) => (
              <Card key={result.id} sx={{ borderRadius: 3, p: 2.5, position: "relative" }}>
                <IconButton
                  size="small"
                  onClick={() => setSearchResults(null)}
                  sx={{ position: "absolute", top: 8, right: 8 }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
                <Typography variant="h6" sx={{ fontWeight: 700, pr: 4 }}>
                  {result.name}
                </Typography>
                <Typography sx={{ color: "text.secondary", fontSize: 14, mb: 1.5 }}>
                  {result.province ? `${result.province} · ` : ""}
                  {result.tag}
                </Typography>
                {result.imageUrl && (
                  <Box
                    component="img"
                    src={result.imageUrl}
                    alt={result.name}
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                    sx={{ width: "100%", maxHeight: 260, objectFit: "cover", borderRadius: 2, mb: 1.5 }}
                  />
                )}
                <Typography sx={{ whiteSpace: "pre-line", lineHeight: 1.8 }}>
                  {result.article || "Bài viết giới thiệu đang được cập nhật."}
                </Typography>
                <Button
                  size="small"
                  sx={{ mt: 1.5 }}
                  onClick={() => navigate(`/destinations/${result.id}`)}
                >
                  Xem chi tiết &amp; đánh giá
                </Button>
              </Card>
            ))}
          </Stack>
        )}

        {searchResults && searchResults.length === 0 && !searching && (
          <Typography sx={{ color: "text.secondary", textAlign: "center", mt: 2 }}>
            Chưa tìm thấy bài viết nào khớp với "{lastQuery}" trong hệ thống — trợ lý AI đã được hỏi thay bạn, hãy xem khung chat.
          </Typography>
        )}
      </Container>

      <Container maxWidth="lg" sx={{ mt: 10 }}>
        <Typography sx={{ textAlign: "center", color: "secondary.dark", fontWeight: 700, fontSize: 13, letterSpacing: "0.14em", textTransform: "uppercase", mb: 1 }}>
          Khám phá theo vùng
        </Typography>
        <Typography variant="h3" sx={{ mb: 1.5, textAlign: "center", fontSize: { xs: "2rem", md: "2.75rem" } }}>
          Bản đồ du lịch Việt Nam
        </Typography>
        <Typography sx={{ color: "text.secondary", textAlign: "center", mb: 4 }}>
          Chọn một vùng du lịch hoặc bấm vào tỉnh/thành trên bản đồ để khám phá
        </Typography>
        <VietnamTourismMap />
        <Box sx={{ textAlign: "center", mt: 4 }}>
          <Button variant="outlined" size="large" onClick={() => navigate("/tourism-map")}>
            Xem bản đồ đầy đủ
          </Button>
        </Box>
      </Container>

      <Container maxWidth="lg" sx={{ mt: 10, mb: 8 }}>
        <Typography sx={{ textAlign: "center", color: "secondary.dark", fontWeight: 700, fontSize: 13, letterSpacing: "0.14em", textTransform: "uppercase", mb: 1 }}>
          Được yêu thích
        </Typography>
        <Typography variant="h3" sx={{ mb: 1.5, textAlign: "center", fontSize: { xs: "2rem", md: "2.75rem" } }}>
          Điểm đến nổi bật
        </Typography>
        <Typography sx={{ color: "text.secondary", textAlign: "center", mb: 4 }}>
          Những địa điểm được yêu thích nhất bởi các du khách
        </Typography>

        {loadingFeatured ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Grid container spacing={3}>
            {featuredSpots.map((place) => (
              <Grid item xs={12} sm={6} md={4} key={place.path}>
                <Card
                  sx={{
                    borderRadius: 4,
                    overflow: "hidden",
                    height: "100%",
                    "&:hover": { transform: "translateY(-6px)", boxShadow: "0 20px 44px rgba(14,34,38,0.16)" },
                    "&:hover img": { transform: "scale(1.06)" },
                  }}
                >
                  <Box
                    sx={{
                      height: 190,
                      position: "relative",
                      cursor: "pointer",
                      overflow: "hidden",
                    }}
                    onClick={() => navigate(place.path)}
                  >
                    <Box
                      component="img"
                      src={place.image}
                      alt={place.name}
                      loading="lazy"
                      sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transition: "transform .6s ease" }}
                    />
                  </Box>
                  <Box sx={{ p: 2.5 }}>
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 700, cursor: "pointer" }}
                      onClick={() => navigate(place.path)}
                    >
                      {place.name}
                    </Typography>
                    <Typography sx={{ color: "text.secondary", fontSize: 14, mb: 1.5 }}>
                      {place.subtitle}
                    </Typography>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <RatingSummary averageRating={place.averageRating} ratingCount={place.ratingCount} />
                      <Button size="small" variant="outlined" onClick={() => navigate(place.path)}>
                        Xem ngay
                      </Button>
                    </Stack>
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {!loadingFeatured && (
          <Box sx={{ textAlign: "center", mt: 4 }}>
            <Button variant="outlined" size="large" onClick={() => navigate("/destinations")}>
              Xem tất cả địa điểm theo tỉnh/thành
            </Button>
          </Box>
        )}
      </Container>

      <Box sx={{ bgcolor: "#F1EDE3", py: { xs: 8, md: 11 } }}>
        <Container maxWidth="lg">
          <Typography variant="h3" sx={{ mb: 6, textAlign: "center", fontSize: { xs: "2rem", md: "2.75rem" } }}>
            Vì sao chọn Travel Assist?
          </Typography>
          <Grid container spacing={4}>
            {FEATURES.map((feature) => (
              <Grid item xs={12} sm={6} md={3} key={feature.title}>
                <Stack spacing={1.5} alignItems="center" textAlign="center" sx={{ p: 3, height: "100%", bgcolor: "#fff", borderRadius: 4, border: "1px solid rgba(14,34,38,.08)", transition: "transform .25s ease, box-shadow .25s ease", "&:hover": { transform: "translateY(-4px)", boxShadow: "0 16px 36px rgba(14,34,38,.10)" } }}>
                  <Box sx={{ width: 56, height: 56, borderRadius: "16px", display: "grid", placeItems: "center", bgcolor: "rgba(15,107,99,.10)" }}>
                    {feature.icon}
                  </Box>
                  <Typography sx={{ fontWeight: 700 }}>{feature.title}</Typography>
                  <Typography sx={{ color: "text.secondary", fontSize: 14 }}>
                    {feature.description}
                  </Typography>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      <Box
        sx={{
          background: "radial-gradient(1200px 400px at 85% -20%, rgba(242,165,65,.28), transparent 60%), linear-gradient(135deg, #0F6B63 0%, #0A4A45 100%)",
          color: "white",
          py: { xs: 9, md: 12 },
          textAlign: "center",
        }}
      >
        <Container maxWidth="sm">
          <Typography variant="h3" sx={{ mb: 2, fontSize: { xs: "2rem", md: "2.75rem" } }}>
            Sẵn sàng cho chuyến đi tiếp theo?
          </Typography>
          <Typography sx={{ opacity: 0.85, mb: 3 }}>
            Đăng nhập ngay để nhận gợi ý cá nhân hoá từ trợ lý AI của chúng tôi.
          </Typography>
          <Button
            variant="contained"
            size="large"
            color="secondary"
            onClick={() => navigate(authenticated ? "/feed" : "/login")}
          >
            {authenticated ? "Vào trang của tôi" : "Đăng nhập / Đăng ký"}
          </Button>
        </Container>
      </Box>

      <Box sx={{ py: 3, textAlign: "center", color: "text.secondary", fontSize: 13 }}>
        © {new Date().getFullYear()} Travel Assist. All rights reserved.
      </Box>
      </Box>

      <ChatbotWidget ref={chatbotRef} />
    </Box>
  );
}
