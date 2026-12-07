import BeachAccessIcon from "@mui/icons-material/BeachAccess";
import TerrainIcon from "@mui/icons-material/Terrain";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import ParkIcon from "@mui/icons-material/Park";
import WavesIcon from "@mui/icons-material/Waves";
import PlaceIcon from "@mui/icons-material/Place";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ForestIcon from "@mui/icons-material/Forest";

const VISUALS = {
  park: {
    icon: ParkIcon,
    gradient: "linear-gradient(135deg, #8e9eab 0%, #eef2f3 100%)",
  },
  beach: {
    icon: BeachAccessIcon,
    gradient: "linear-gradient(135deg, #2193b0 0%, #6dd5ed 100%)",
  },
  city: {
    icon: LocationCityIcon,
    gradient: "linear-gradient(135deg, #f7971e 0%, #ffd200 100%)",
  },
  terrain: {
    icon: TerrainIcon,
    gradient: "linear-gradient(135deg, #43cea2 0%, #185a9d 100%)",
  },
  waves: {
    icon: WavesIcon,
    gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
  },
  heritage: {
    icon: AccountBalanceIcon,
    gradient: "linear-gradient(135deg, #b79891 0%, #94716b 100%)",
  },
  eco: {
    icon: ForestIcon,
    gradient: "linear-gradient(135deg, #56ab2f 0%, #a8e063 100%)",
  },
};

const DEFAULT_VISUAL = {
  icon: PlaceIcon,
  gradient: "linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
};

export const getDestinationVisual = (iconKey) => VISUALS[iconKey] || DEFAULT_VISUAL;
