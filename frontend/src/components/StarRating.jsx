import { useState } from "react";
import { Box } from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";

export default function StarRating({ value = 0, onChange, readOnly = false, size = 22 }) {
  const [hovered, setHovered] = useState(0);
  const interactive = !readOnly && typeof onChange === "function";
  const displayValue = interactive && hovered > 0 ? hovered : value;

  return (
    <Box
      sx={{ display: "inline-flex", cursor: interactive ? "pointer" : "default" }}
      onMouseLeave={() => interactive && setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(displayValue);
        const Icon = filled ? StarIcon : StarBorderIcon;
        return (
          <Icon
            key={star}
            sx={{ fontSize: size, color: filled ? "#f5a623" : "#cfd3da" }}
            onMouseEnter={() => interactive && setHovered(star)}
            onClick={() => interactive && onChange(star)}
          />
        );
      })}
    </Box>
  );
}
