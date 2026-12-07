import { useCallback, useEffect } from "react";
import { MapContainer, GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import { normalizeProvinceName } from "../../utils/vietnamRegions";

const COLOR_DEFAULT = "#E5E7EB";
const COLOR_SELECTED = "#5FB3A8";
const COLOR_HOVERED = "#0A4A45";
const COLOR_BORDER = "#FFFFFF";

// Canh bản đồ vừa khít với toàn bộ ranh giới GeoJSON, chỉ chạy một lần khi dữ
// liệu được nạp (không phụ thuộc vào selectedRegion/hoveredProvince).
function FitBoundsOnLoad({ geojson }) {
  const map = useMap();

  useEffect(() => {
    if (!geojson) return;
    const layer = new L.GeoJSON(geojson);
    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [16, 16] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geojson]);

  return null;
}

export default function VietnamMap({
  geojson,
  provinceKeyToRegionId,
  selectedRegionId,
  hoveredProvinceKey,
  onProvinceHover,
  onProvinceLeave,
  onProvinceClick,
}) {
  const getFeatureKey = useCallback(
    (feature) => normalizeProvinceName(feature.properties?.tenTinh),
    []
  );

  const getFeatureStyle = useCallback(
    (feature) => {
      const key = getFeatureKey(feature);
      const regionId = provinceKeyToRegionId.get(key);
      const isInSelectedRegion = selectedRegionId && regionId === selectedRegionId;
      const isHovered = isInSelectedRegion && hoveredProvinceKey === key;

      return {
        fillColor: isHovered ? COLOR_HOVERED : isInSelectedRegion ? COLOR_SELECTED : COLOR_DEFAULT,
        fillOpacity: 1,
        color: COLOR_BORDER,
        weight: 1,
        className: "vietnam-map-province",
      };
    },
    [getFeatureKey, provinceKeyToRegionId, selectedRegionId, hoveredProvinceKey]
  );

  const onEachFeature = useCallback(
    (feature, layer) => {
      const key = getFeatureKey(feature);
      layer.on({
        mouseover: () => onProvinceHover(key),
        mouseout: () => onProvinceLeave(key),
        click: () => onProvinceClick(key),
      });
    },
    [getFeatureKey, onProvinceHover, onProvinceLeave, onProvinceClick]
  );

  return (
    <MapContainer
      className="vietnam-map-container"
      style={{ background: "#ffffff" }}
      zoomControl={false}
      attributionControl={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
      dragging={false}
      zoomSnap={0}
      center={[16.0, 107.8]}
      zoom={5}
    >
      <FitBoundsOnLoad geojson={geojson} />
      <GeoJSON data={geojson} style={getFeatureStyle} onEachFeature={onEachFeature} />
    </MapContainer>
  );
}
