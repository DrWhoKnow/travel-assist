import { useEffect, useState } from "react";
import { STICKY_BELOW_NAV } from "../components/SiteNavBar";
import { useNavigate, useParams } from "react-router-dom";
import {
  AppBar,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  IconButton,
  Snackbar,
  Alert,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import StarRating from "../components/StarRating";
import RatingSummary from "../components/RatingSummary";
import ChatbotWidget from "../components/ChatbotWidget";
import { useCurrentDestination } from "../components/NavigationProvider";
import {
  deleteRating,
  getDestination,
  getRatings,
  rateDestination,
  replyToRating,
} from "../services/searchService";
import { isAuthenticated, hasRole, getCurrentUserId } from "../services/authenticationService";
import { getDestinationVisual } from "../utils/destinationVisuals";
import { getErrorMessage } from "../utils/errorMessage";
import useGoBack from "../hooks/useGoBack";

export default function DestinationDetail() {
  const { destinationId } = useParams();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [destination, setDestination] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(false);
  const [draftStars, setDraftStars] = useState(0);
  const [draftComment, setDraftComment] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyingId, setReplyingId] = useState(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("success");

  const showError = (error, fallback) => {
    setSnackbarSeverity("error");
    setSnackbarMessage(getErrorMessage(error, fallback));
    setSnackbarOpen(true);
  };

  const loadRatings = () => {
    getRatings(destinationId)
      .then((response) => setRatings(response.data.result))
      .catch(() => setRatings([]));
  };

  const load = () => {
    setLoading(true);
    getDestination(destinationId)
      .then((response) => setDestination(response.data.result))
      .catch((error) => showError(error, "Không tải được thông tin địa điểm."))
      .finally(() => setLoading(false));
    loadRatings();
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinationId]);

  useEffect(() => {
    if (!destination) return;
    const myExisting = ratings.find((r) => r.userId === getCurrentUserId());
    setDraftStars(destination.myRating || 0);
    setDraftComment(myExisting?.comment || "");
  }, [destination, ratings]);

  useCurrentDestination(
    destination
      ? {
          name: destination.name,
          query: [destination.name, destination.address, destination.province, "Việt Nam"].filter(Boolean).join(", "),
          lat: destination.latitude,
          lng: destination.longitude,
        }
      : null
  );

  const canReply = hasRole("ADMIN") || hasRole("BUSINESS") || hasRole("GOVERNMENT");

  const handleReply = async (ratingId) => {
    const comment = (replyDrafts[ratingId] || "").trim();
    if (!comment) return;
    setReplyingId(ratingId);
    try {
      await replyToRating(destinationId, ratingId, comment);
      setReplyDrafts((prev) => ({ ...prev, [ratingId]: "" }));
      loadRatings();
    } catch (error) {
      showError(error, "Không gửi được phản hồi (có thể bạn không có quyền trên địa điểm/phạm vi này).");
    } finally {
      setReplyingId(null);
    }
  };

  const handleDeleteRating = async (ratingId) => {
    try {
      await deleteRating(destinationId, ratingId);
      loadRatings();
      load();
    } catch (error) {
      showError(error, "Không xoá được đánh giá này.");
    }
  };

  const handleSubmitRating = async () => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    if (!draftStars) return;
    setRating(true);
    try {
      await rateDestination(destinationId, draftStars, draftComment.trim());
      setSnackbarSeverity("success");
      setSnackbarMessage("Đã ghi nhận đánh giá của bạn!");
      setSnackbarOpen(true);
      load();
    } catch (error) {
      showError(error, "Không gửi được đánh giá.");
    } finally {
      setRating(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!destination) return null;

  const visual = getDestinationVisual(destination.iconKey);
  const Icon = visual.icon;

  return (
    <Box>
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert severity={snackbarSeverity} variant="filled" sx={{ width: "100%" }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>

      <AppBar position="sticky" color="transparent" elevation={0} sx={{ bgcolor: "white", borderBottom: "1px solid #eee", ...STICKY_BELOW_NAV }}>
        <Toolbar>
          <IconButton onClick={goBack} sx={{ mr: 1 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {destination.name}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          height: { xs: 180, md: 260 },
          background: visual.gradient,
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {destination.imageUrl ? (
          <Box
            component="img"
            src={destination.imageUrl}
            alt={destination.name}
            onError={(e) => {
              e.target.style.display = "none";
            }}
            sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <Icon sx={{ fontSize: 72 }} />
        )}
      </Box>

      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Card sx={{ borderRadius: 3, p: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
            {destination.name}
          </Typography>
          <Typography sx={{ color: "text.secondary", mb: destination.address ? 0.5 : 2 }}>
            {destination.province ? `${destination.province} · ` : ""}
            {destination.tag}
          </Typography>
          {destination.address && (
            <Typography sx={{ color: "text.secondary", fontSize: 13, mb: 2 }}>
              📍 {destination.address}
            </Typography>
          )}

          <Box sx={{ mb: 3 }}>
            <RatingSummary
              averageRating={destination.averageRating}
              ratingCount={destination.ratingCount}
              size={22}
            />
          </Box>

          <Typography sx={{ whiteSpace: "pre-line", lineHeight: 1.8, mb: 3 }}>
            {destination.article || "Thông tin giới thiệu đang được cập nhật."}
          </Typography>

          <Box sx={{ borderTop: "1px solid #eee", pt: 2.5, textAlign: "center" }}>
            <Typography sx={{ fontWeight: 600, mb: 1 }}>
              {destination.myRating ? "Bạn đã chấm điểm cho địa điểm này" : "Bạn đánh giá địa điểm này thế nào?"}
            </Typography>
            <StarRating
              value={draftStars}
              onChange={setDraftStars}
              readOnly={rating}
              size={32}
            />
          </Box>
        </Card>

        <Card sx={{ borderRadius: 3, p: 3, mt: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
            Viết đánh giá của bạn
          </Typography>
          <TextField
            fullWidth
            multiline
            minRows={3}
            placeholder="Chia sẻ cảm nhận của bạn về địa điểm này..."
            value={draftComment}
            onChange={(e) => setDraftComment(e.target.value)}
            disabled={rating}
            sx={{ mb: 2 }}
          />
          <Button
            variant="contained"
            disabled={rating || !draftStars}
            onClick={handleSubmitRating}
          >
            {destination.myRating ? "Cập nhật đánh giá" : "Gửi đánh giá"}
          </Button>
        </Card>

        <Card sx={{ borderRadius: 3, p: 3, mt: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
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
                  <Box key={r.id}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box>
                        <StarRating value={r.stars} readOnly size={16} />
                        {r.comment && (
                          <Typography sx={{ mt: 0.5, fontSize: 14 }}>{r.comment}</Typography>
                        )}
                      </Box>
                      {canDelete && (
                        <IconButton size="small" onClick={() => handleDeleteRating(r.id)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Stack>

                    {r.replyComment && (
                      <Box sx={{ mt: 1.5, ml: 2, p: 1.5, bgcolor: "#f5f6fa", borderRadius: 2 }}>
                        <Typography sx={{ fontSize: 12, fontWeight: 700, color: "primary.main" }}>
                          Phản hồi
                        </Typography>
                        <Typography sx={{ fontSize: 14 }}>{r.replyComment}</Typography>
                      </Box>
                    )}

                    {canReply && !r.replyComment && (
                      <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                        <TextField
                          size="small"
                          fullWidth
                          placeholder="Viết phản hồi..."
                          value={replyDrafts[r.id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                        />
                        <Button
                          variant="outlined"
                          size="small"
                          disabled={replyingId === r.id || !(replyDrafts[r.id] || "").trim()}
                          onClick={() => handleReply(r.id)}
                        >
                          Gửi
                        </Button>
                      </Stack>
                    )}
                  </Box>
                );
              })}
            </Stack>
          )}
        </Card>
      </Container>
      <ChatbotWidget />
    </Box>
  );
}
