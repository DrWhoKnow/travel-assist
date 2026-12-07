import { Stack, Typography } from "@mui/material";
import StarRating from "./StarRating";

export default function RatingSummary({ averageRating, ratingCount, size = 16 }) {
  if (!ratingCount) {
    return (
      <Typography sx={{ fontSize: size === 16 ? 12 : 14, color: "text.secondary", fontStyle: "italic" }}>
        Chưa có đánh giá
      </Typography>
    );
  }

  return (
    <Stack direction="row" alignItems="center" spacing={0.5}>
      <StarRating value={averageRating} readOnly size={size} />
      <Typography sx={{ fontSize: size === 16 ? 12 : 14, color: "text.secondary" }}>
        {averageRating.toFixed(1)}/5 ({ratingCount} đánh giá)
      </Typography>
    </Stack>
  );
}
