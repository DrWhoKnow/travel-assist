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
  loadProvinceGuide,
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

function ListSection({ header, items }) {
  if (!items || items.length === 0) return null;
  return (
    <Box className="province-guide__section">
      <Typography variant="h5" className="province-guide__section-title">
        {header}
      </Typography>
      <Box component="ul" className="province-guide__list">
        {items.map((item, i) => (
          <Box component="li" key={i} className="province-guide__list-item">
            <Typography component="span" className="province-guide__list-item-name">
              {item.name}
            </Typography>
            {item.desc && (
              <Typography component="span" className="province-guide__list-item-desc">
                {" "}
                — {item.desc}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default function ProvinceGuide() {
  const { provinceName } = useParams();
  const goBack = useGoBack();
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, severity: "success", message: "" });

  useCurrentDestination(guide ? { name: guide.title, query: `${guide.title}, Việt Nam` } : null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadProvinceGuide(decodeURIComponent(provinceName))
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
  }, [provinceName]);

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
                Giới thiệu về {guide.title}
              </Typography>
              {guide.mergedFrom && (
                <Typography className="province-guide__merged-note">{guide.mergedFrom}</Typography>
              )}
              {guide.overview.split("\n\n").map((p, i) => (
                <Typography key={i} className="province-guide__overview-text">
                  {p}
                </Typography>
              ))}
            </Box>

            <ListSection header={guide.attractions.header} items={guide.attractions.items} />
            <ListSection header={guide.activities.header} items={guide.activities.items} />
            <ListSection header={guide.flavors.header} items={guide.flavors.items} />
            <ListSection header={guide.events.header} items={guide.events.items} />

            <GuideRatingSection
              guideKey={`province:${decodeURIComponent(provinceName)}`}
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
