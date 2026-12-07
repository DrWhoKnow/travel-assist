import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Container,
  Box,
  Grid,
  CircularProgress,
  Snackbar,
  Alert,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import useGoBack from "../hooks/useGoBack";
import {
  loadSpotlightGuide,
  HERO_IMAGE_URL,
  ICON_CALENDAR_URL,
  ICON_THERMOMETER_URL,
  ICON_TRANSIT_URL,
} from "../utils/provinceGuide";
import GuideRatingSection from "../components/GuideRatingSection";
import ChatbotWidget from "../components/ChatbotWidget";
import { useCurrentDestination } from "../components/NavigationProvider";
import "./ProvinceGuide.css";

function InfoCard({ iconUrl, label, value, desc }) {
  return (
    <Box className="province-guide__info-card">
      <Box className="province-guide__info-icon">
        <img src={iconUrl} alt="" width={18} height={20} />
      </Box>
      <Typography className="province-guide__info-label">{label}</Typography>
      <Typography className="province-guide__info-value">{value}</Typography>
      <Typography className="province-guide__info-desc">{desc}</Typography>
    </Box>
  );
}

export default function SpotlightGuide() {
  const { provinceName, spotSlug } = useParams();
  const goBack = useGoBack();
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, severity: "success", message: "" });

  useCurrentDestination(
    guide ? { name: guide.title, query: `${guide.title}, ${decodeURIComponent(provinceName)}, Việt Nam` } : null
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadSpotlightGuide(decodeURIComponent(provinceName), decodeURIComponent(spotSlug))
      .then((data) => {
        if (active) setGuide(data);
      })
      .catch(() => {
        if (active) setError("Không thể tải thông tin cho địa điểm này.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [provinceName, spotSlug]);

  return (
    <Box className="province-guide-page">
      <AppBar position="static" color="transparent" elevation={0} className="province-guide__appbar">
        <Toolbar>
          <IconButton edge="start" onClick={goBack} aria-label="Quay lại">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ ml: 1 }}>
            Điểm đến
          </Typography>
        </Toolbar>
      </AppBar>

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && error && (
        <Container sx={{ py: 6 }}>
          <Typography color="error">{error}</Typography>
        </Container>
      )}

      {!loading && guide && (
        <>
          <Box
            className="province-guide__hero"
            style={{ backgroundImage: `url(${HERO_IMAGE_URL})` }}
          >
            <Box className="province-guide__hero-overlay" />
            <Container maxWidth="md" className="province-guide__hero-content">
              <Typography variant="h3" className="province-guide__title">
                {guide.title}
              </Typography>
              <Typography className="province-guide__intro">{guide.intro}</Typography>
            </Container>
          </Box>

          <Container maxWidth="md" sx={{ mt: -4, position: "relative", zIndex: 2 }}>
            <Grid container spacing={2} className="province-guide__info-row">
              <Grid item xs={12} md={4}>
                <InfoCard
                  iconUrl={ICON_CALENDAR_URL}
                  label="Thời điểm tốt nhất"
                  value={guide.bestTime.value}
                  desc={guide.bestTime.desc}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <InfoCard
                  iconUrl={ICON_THERMOMETER_URL}
                  label="Khí hậu & thời tiết"
                  value={guide.climate.value}
                  desc={guide.climate.desc}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <InfoCard
                  iconUrl={ICON_TRANSIT_URL}
                  label="Cách di chuyển"
                  value={guide.transport.value}
                  desc={guide.transport.desc}
                />
              </Grid>
            </Grid>

            <Box className="province-guide__section">
              <Typography variant="h5" className="province-guide__section-title">
                {guide.sectionTitle || `Điểm nổi bật tại ${guide.title}`}
              </Typography>
              {guide.highlights.map((h, i) => (
                <Box key={i} sx={{ mb: 3 }}>
                  <Typography sx={{ fontWeight: 700, color: "#2b2b2b", mb: 0.5 }}>
                    {h.heading}
                  </Typography>
                  <Typography className="province-guide__overview-text">{h.body}</Typography>
                </Box>
              ))}
            </Box>

            <GuideRatingSection
              guideKey={`spot:${decodeURIComponent(provinceName)}/${decodeURIComponent(spotSlug)}`}
              onSnackbar={(severity, message) => setSnackbar({ open: true, severity, message })}
            />
          </Container>
          <Box sx={{ height: 48 }} />
        </>
      )}

      <ChatbotWidget />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
