import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, IconButton, Stack, TextField, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import StarRating from "./StarRating";
import {
  deleteGuideRating,
  getGuideRatings,
  getMyGuideRating,
  rateGuide,
} from "../services/searchService";
import { isAuthenticated, getCurrentUserId, hasRole } from "../services/authenticationService";
import { getErrorMessage } from "../utils/errorMessage";

// Khối đánh giá + bình luận dùng chung cho các trang tỉnh/điểm nổi bật tĩnh
// (ProvinceGuide, SpotlightGuide), định danh bằng guideKey thay vì destinationId.
// Hiển thị tối đa 5 đánh giá gần nhất; tổng số đánh giá lưu trong DB không bị giới hạn.
export default function GuideRatingSection({ guideKey, onSnackbar }) {
  const navigate = useNavigate();
  const [ratings, setRatings] = useState([]);
  const [myStars, setMyStars] = useState(0);
  const [draftStars, setDraftStars] = useState(0);
  const [draftComment, setDraftComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadRatings = () => {
    getGuideRatings(guideKey)
      .then((response) => setRatings(response.data.result))
      .catch(() => setRatings([]));
  };

  useEffect(() => {
    loadRatings();
    if (isAuthenticated()) {
      getMyGuideRating(guideKey)
        .then((response) => setMyStars(response.data.result || 0))
        .catch(() => setMyStars(0));
    } else {
      setMyStars(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideKey]);

  useEffect(() => {
    const mine = ratings.find((r) => r.userId === getCurrentUserId());
    setDraftStars(myStars || 0);
    setDraftComment(mine?.comment || "");
  }, [ratings, myStars]);

  const notify = (severity, message) => {
    if (onSnackbar) onSnackbar(severity, message);
  };

  const handleSubmit = async () => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    if (!draftStars) return;
    setSubmitting(true);
    try {
      await rateGuide(guideKey, draftStars, draftComment.trim());
      setMyStars(draftStars);
      loadRatings();
      notify("success", "Đã ghi nhận đánh giá của bạn!");
    } catch (error) {
      notify("error", getErrorMessage(error, "Không gửi được đánh giá."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (ratingId) => {
    try {
      await deleteGuideRating(ratingId);
      loadRatings();
    } catch (error) {
      notify("error", getErrorMessage(error, "Không xoá được đánh giá này."));
    }
  };

  return (
    <>
      {/* Khối 1: chấm điểm */}
      <Box className="province-guide__section">
        <Typography variant="h5" className="province-guide__section-title">
          Bạn đánh giá địa điểm này thế nào?
        </Typography>
        <StarRating value={draftStars} onChange={setDraftStars} readOnly={submitting} size={32} />
      </Box>

      {/* Khối 2: viết bình luận + gửi */}
      <Box className="province-guide__section">
        <Typography variant="h5" className="province-guide__section-title">
          Viết đánh giá của bạn
        </Typography>
        <TextField
          fullWidth
          multiline
          minRows={3}
          placeholder="Chia sẻ cảm nhận của bạn về địa điểm này..."
          value={draftComment}
          onChange={(e) => setDraftComment(e.target.value)}
          disabled={submitting}
          sx={{ mb: 2, bgcolor: "#fff" }}
        />
        <Button variant="contained" disabled={submitting || !draftStars} onClick={handleSubmit}>
          {myStars ? "Cập nhật đánh giá" : "Gửi đánh giá"}
        </Button>
      </Box>

      {/* Khối 3: danh sách đánh giá từ du khách, tối đa 5 */}
      <Box className="province-guide__section">
        <Typography variant="h5" className="province-guide__section-title">
          Đánh giá từ du khách ({ratings.length})
        </Typography>
        {ratings.length === 0 ? (
          <Typography sx={{ color: "text.secondary", fontStyle: "italic" }}>
            Chưa có đánh giá nào.
          </Typography>
        ) : (
          <Stack spacing={2.5} divider={<Box sx={{ borderBottom: "1px solid #eee" }} />}>
            {ratings.slice(0, 5).map((r) => {
              const canDelete = hasRole("ADMIN") || r.userId === getCurrentUserId();
              return (
                <Stack key={r.id} direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <StarRating value={r.stars} readOnly size={16} />
                    {r.comment && (
                      <Typography sx={{ mt: 0.5, fontSize: 14, color: "#444" }}>{r.comment}</Typography>
                    )}
                  </Box>
                  {canDelete && (
                    <IconButton size="small" onClick={() => handleDelete(r.id)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              );
            })}
          </Stack>
        )}
      </Box>
    </>
  );
}
