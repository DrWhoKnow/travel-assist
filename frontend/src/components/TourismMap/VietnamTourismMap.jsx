import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Box, CircularProgress, Grid } from "@mui/material";
import VietnamMap from "./VietnamMap";
import RegionButtons from "./RegionButtons";
import RegionGallery from "./RegionGallery";
import { loadVietnamRegionsData } from "../../utils/vietnamRegions";
import "./TourismMap.css";

export default function VietnamTourismMap() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selectedRegionId, setSelectedRegionId] = useState(null);
  const [hoveredProvinceKey, setHoveredProvinceKey] = useState(null);

  useEffect(() => {
    loadVietnamRegionsData()
      .then((result) => {
        setData(result);
        setSelectedRegionId("trung-du-mien-nui-bac-bo");
      })
      .catch((err) => setError(err.message || "Không tải được dữ liệu bản đồ."));
  }, []);

  const selectedRegion = useMemo(
    () => data?.regions.find((region) => region.id === selectedRegionId) || null,
    [data, selectedRegionId]
  );

  // Chọn vùng (từ nút bấm): xoá hover cũ, không giữ lại lựa chọn trước đó.
  const handleSelectRegion = useCallback((regionId) => {
    setSelectedRegionId((prev) => (prev === regionId ? prev : regionId));
    setHoveredProvinceKey(null);
  }, []);

  const handleProvinceHover = useCallback(
    (key) => {
      if (!data) return;
      const regionId = data.provinceKeyToRegionId.get(key);
      // Chỉ áp dụng hover nếu tỉnh thuộc vùng đang được chọn.
      if (regionId && regionId === selectedRegionId) {
        setHoveredProvinceKey(key);
      }
    },
    [data, selectedRegionId]
  );

  const handleProvinceLeave = useCallback((key) => {
    setHoveredProvinceKey((prev) => (prev === key ? null : prev));
  }, []);

  // Click vào tỉnh: tự xác định vùng theo CSV, chuyển selectedRegion, và giữ
  // tỉnh đó ở trạng thái hover (vì con trỏ vẫn đang ở trên nó).
  const handleProvinceClick = useCallback(
    (key) => {
      if (!data) return;
      const regionId = data.provinceKeyToRegionId.get(key);
      if (!regionId) return;
      setSelectedRegionId(regionId);
      setHoveredProvinceKey(key);
    },
    [data]
  );

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!data) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={7}>
        <Box sx={{ height: { xs: 360, md: 520 } }}>
          <VietnamMap
            geojson={data.geojson}
            provinceKeyToRegionId={data.provinceKeyToRegionId}
            selectedRegionId={selectedRegionId}
            hoveredProvinceKey={hoveredProvinceKey}
            onProvinceHover={handleProvinceHover}
            onProvinceLeave={handleProvinceLeave}
            onProvinceClick={handleProvinceClick}
          />
        </Box>
        <Box sx={{ mt: 3 }}>
          <RegionButtons regions={data.regions} selectedRegionId={selectedRegionId} onSelect={handleSelectRegion} />
        </Box>
      </Grid>

      <Grid item xs={12} md={5}>
        <RegionGallery region={selectedRegion} />
      </Grid>
    </Grid>
  );
}
