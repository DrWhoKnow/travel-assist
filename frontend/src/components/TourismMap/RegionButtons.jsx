import "./TourismMap.css";

export default function RegionButtons({ regions, selectedRegionId, onSelect }) {
  return (
    <div className="region-buttons-grid">
      {regions.map((region) => (
        <button
          key={region.id}
          type="button"
          className={`region-button${selectedRegionId === region.id ? " region-button--active" : ""}`}
          onClick={() => onSelect(region.id)}
        >
          {region.name}
        </button>
      ))}
    </div>
  );
}
