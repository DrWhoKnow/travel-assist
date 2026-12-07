import { Box, Button, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { getRegionGalleryImages } from "../../utils/regionGallery";
import "./TourismMap.css";

export default function RegionGallery({ region }) {
  const navigate = useNavigate();

  if (!region) {
    return (
      <Box className="region-gallery region-gallery--empty">
        <Typography color="text.secondary" textAlign="center">
          Chọn một vùng du lịch trên bản đồ hoặc trong danh sách để xem thông tin chi tiết.
        </Typography>
      </Box>
    );
  }

  const images = getRegionGalleryImages(region, 5);
  const [heroImage, ...smallImages] = images;

  return (
    <Box className="region-gallery">
      {heroImage && (
        <Box
          component="img"
          src={heroImage.url}
          alt={heroImage.alt}
          loading="lazy"
          onError={(e) => {
            e.target.style.display = "none";
          }}
          className="region-gallery__hero"
        />
      )}

      {smallImages.length > 0 && (
        <Box className="region-gallery__grid">
          {smallImages.map((image) => (
            <Box
              key={image.url}
              component="img"
              src={image.url}
              alt={image.alt}
              loading="lazy"
              onError={(e) => {
                e.target.style.display = "none";
              }}
              className="region-gallery__thumb"
            />
          ))}
        </Box>
      )}

      <Typography variant="h5" sx={{ fontWeight: 700, mt: 2 }}>
        {region.name}
      </Typography>
      <Typography sx={{ color: "text.secondary", mt: 1, mb: 2 }}>{region.description}</Typography>

      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 3 }}>
        {region.provinces.map((province) => (
          <Box
            key={province.key}
            className="region-gallery__province-chip"
            onClick={() => navigate(`/provinces/${encodeURIComponent(province.csvName)}`)}
            sx={{ cursor: "pointer" }}
          >
            {province.csvName}
          </Box>
        ))}
      </Stack>

      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <Button variant="contained" color="primary" onClick={() => navigate(region.exploreUrl)}>
          Khám phá
        </Button>
      </Box>
    </Box>
  );
}
