import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AppBar,
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  CircularProgress,
  Container,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import IconButton from "@mui/material/IconButton";
import RatingSummary from "../components/RatingSummary";
import { STICKY_BELOW_NAV } from "../components/SiteNavBar";
import { getGuideRatingAverages, getProvinceRanking } from "../services/searchService";
import { getDestinationVisual } from "../utils/destinationVisuals";
import { getProvinceImage } from "../utils/provinceImages";
import useGoBack from "../hooks/useGoBack";
import { PROVINCE_LIST } from "../data/provinceList";
import { SUB_DESTINATIONS } from "../data/subDestinations";

export default function Destinations() {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [provinces, setProvinces] = useState([]);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [spotAverages, setSpotAverages] = useState({});
  const buildStaticProvinceList = () =>
    PROVINCE_LIST.map((province) => ({
      province,
      rank: null,
      averageRating: 0,
      ratedDestinationCount: 0,
      totalDestinationCount: 0,
      imageUrl: null,
    }));

  const mergeWithRankingStats = (rankingResult) => {
    const statsByProvince = new Map((rankingResult || []).map((entry) => [entry.province, entry]));
    const merged = PROVINCE_LIST.map(
      (province) =>
        statsByProvince.get(province) || {
          province,
          rank: null,
          averageRating: 0,
          ratedDestinationCount: 0,
          totalDestinationCount: 0,
          imageUrl: null,
        }
    );
    return merged.sort((a, b) => {
      if (a.rank == null && b.rank == null) return a.province.localeCompare(b.province);
      if (a.rank == null) return 1;
      if (b.rank == null) return -1;
      return a.rank - b.rank;
    });
  };

  const loadProvinces = () => {
    setLoadingProvinces(true);
    getProvinceRanking()
      .then((response) => setProvinces(mergeWithRankingStats(response.data.result)))
      .catch(() => setProvinces(buildStaticProvinceList()))
      .finally(() => setLoadingProvinces(false));
  };

  useEffect(() => {
    loadProvinces();
    getGuideRatingAverages()
      .then((response) => {
        const byKey = {};
        (response.data.result || []).forEach((entry) => {
          byKey[entry.guideKey] = entry;
        });
        setSpotAverages(byKey);
      })
      .catch(() => setSpotAverages({}));
  }, []);

  const handleToggle = (province) => (_event, isExpanded) => {
    setExpanded(isExpanded ? province : null);
  };

  return (
    <Box>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ bgcolor: "white", borderBottom: "1px solid #eee", ...STICKY_BELOW_NAV }}
      >
        <Toolbar>
          <IconButton onClick={goBack} sx={{ mr: 1 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Xếp hạng tỉnh/thành
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Typography sx={{ color: "text.secondary", mb: 2 }}>
          Điểm của mỗi tỉnh/thành là điểm trung bình các địa danh đã có đánh giá trực thuộc. Bấm vào
          một tỉnh/thành để xem và chấm điểm các địa danh bên trong.
        </Typography>

        {loadingProvinces ? (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Stack spacing={1.5}>
            {provinces.map((p) => (
              <Accordion
                key={p.province}
                expanded={expanded === p.province}
                onChange={handleToggle(p.province)}
                disableGutters
                sx={{ borderRadius: 3, overflow: "hidden", "&:before": { display: "none" } }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={{ xs: 1.5, sm: 2 }}
                    sx={{ width: "100%", pr: 1, flexWrap: "wrap", rowGap: 1 }}
                  >
                    <Box
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/provinces/${encodeURIComponent(p.province)}`);
                      }}
                      sx={{
                        position: "relative",
                        width: { xs: 56, sm: 76 },
                        height: { xs: 56, sm: 76 },
                        flexShrink: 0,
                        borderRadius: 2,
                        overflow: "hidden",
                        background: getDestinationVisual().gradient,
                        cursor: "pointer",
                      }}
                    >
                      {getProvinceImage(p.province) && (
                        <Box
                          component="img"
                          src={getProvinceImage(p.province)}
                          alt={p.province}
                          loading="lazy"
                          onError={(e) => {
                            e.target.style.display = "none";
                          }}
                          sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      )}
                      <Typography
                        sx={{
                          position: "absolute",
                          top: 4,
                          left: 4,
                          minWidth: 22,
                          height: 22,
                          px: 0.5,
                          borderRadius: "11px",
                          bgcolor: p.rank === 1 ? "#f5a623" : "rgba(0,0,0,0.55)",
                          color: "white",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        #{p.rank}
                      </Typography>
                    </Box>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography
                        sx={{ fontWeight: 700, cursor: "pointer", "&:hover": { textDecoration: "underline" } }}
                        noWrap
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/provinces/${encodeURIComponent(p.province)}`);
                        }}
                      >
                        {p.province}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                        {(SUB_DESTINATIONS[p.province] || []).length} địa danh
                      </Typography>
                    </Box>
                    <Box sx={{ flexShrink: 0 }}>
                      <RatingSummary averageRating={p.averageRating || 0} ratingCount={p.ratedDestinationCount} />
                    </Box>
                  </Stack>
                </AccordionSummary>
                <AccordionDetails sx={{ bgcolor: "#f8f9fb", pt: 2 }}>
                  {(SUB_DESTINATIONS[p.province] || []).length === 0 ? (
                    <Typography sx={{ color: "text.secondary", fontStyle: "italic", py: 1 }}>
                      Chưa có địa danh nào.
                    </Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {(SUB_DESTINATIONS[p.province] || []).map((sub) => {
                        const guideKey = `spot:${p.province}/${sub.slug}`;
                        const avg = spotAverages[guideKey];
                        return (
                          <Box
                            key={sub.slug}
                            onClick={() =>
                              navigate(
                                `/provinces/${encodeURIComponent(p.province)}/${encodeURIComponent(sub.slug)}`
                              )
                            }
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              bgcolor: "white",
                              borderRadius: 2,
                              boxShadow: 1,
                              overflow: "hidden",
                              cursor: "pointer",
                            }}
                          >
                            <Box
                              component="img"
                              src={sub.image}
                              alt={sub.name}
                              loading="lazy"
                              sx={{ width: { xs: 76, sm: 112 }, height: { xs: 76, sm: 88 }, flexShrink: 0, objectFit: "cover" }}
                            />
                            <Box sx={{ p: 1.5, flexGrow: 1, minWidth: 0 }}>
                              <Typography sx={{ fontWeight: 600, fontSize: 14 }} noWrap>
                                {sub.name}
                              </Typography>
                              <RatingSummary
                                averageRating={avg?.averageRating || 0}
                                ratingCount={avg?.ratingCount || 0}
                              />
                            </Box>
                          </Box>
                        );
                      })}
                    </Stack>
                  )}
                </AccordionDetails>
              </Accordion>
            ))}
          </Stack>
        )}
      </Container>
    </Box>
  );
}
