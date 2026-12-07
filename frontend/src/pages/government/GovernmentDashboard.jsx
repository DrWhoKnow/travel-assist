import { useEffect, useState } from "react";
import { STICKY_BELOW_NAV } from "../../components/SiteNavBar";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import useGoBack from "../../hooks/useGoBack";
import { getMyInfo } from "../../services/userService";
import { getRanking, getRatings, replyToRating, deleteRating } from "../../services/searchService";
import { getErrorMessage } from "../../utils/errorMessage";
import { getCurrentUserId } from "../../services/authenticationService";

function ReviewsPanel({ destinationId }) {
  const [ratings, setRatings] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [toast, setToast] = useState(null);
  const userId = getCurrentUserId();

  const load = () => {
    getRatings(destinationId)
      .then((res) => setRatings(res.data.result))
      .catch(() => setRatings([]));
  };

  useEffect(() => {
    load();
  }, [destinationId]);

  const submitReply = async (ratingId) => {
    const comment = replyDrafts[ratingId];
    if (!comment || !comment.trim()) return;
    try {
      await replyToRating(destinationId, ratingId, comment.trim());
      setReplyDrafts((d) => ({ ...d, [ratingId]: "" }));
      load();
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không gửi được phản hồi.") });
    }
  };

  const remove = async (ratingId) => {
    try {
      await deleteRating(destinationId, ratingId);
      load();
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không xoá được đánh giá.") });
    }
  };

  return (
    <Box sx={{ mt: 1, pl: 2, borderLeft: "2px solid #eee" }}>
      {toast && (
        <Snackbar open autoHideDuration={4000} onClose={() => setToast(null)}>
          <Alert severity={toast.severity}>{toast.message}</Alert>
        </Snackbar>
      )}
      {ratings.length === 0 && (
        <Typography sx={{ fontSize: 13, color: "text.secondary" }}>Chưa có đánh giá nào.</Typography>
      )}
      {ratings.map((r) => (
        <Box key={r.id} sx={{ py: 1 }}>
          <Typography sx={{ fontSize: 14 }}>
            ⭐ {r.stars} — {r.comment}
          </Typography>
          {r.replyComment && (
            <Typography sx={{ fontSize: 13, color: "primary.main", pl: 1 }}>↳ Phản hồi: {r.replyComment}</Typography>
          )}
          <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
            <TextField
              size="small"
              placeholder="Trả lời đánh giá..."
              value={replyDrafts[r.id] || ""}
              onChange={(e) => setReplyDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
              fullWidth
            />
            <Button size="small" onClick={() => submitReply(r.id)}>
              Gửi
            </Button>
            {r.userId === userId && (
              <Button size="small" color="error" onClick={() => remove(r.id)}>
                Xoá
              </Button>
            )}
          </Stack>
        </Box>
      ))}
    </Box>
  );
}

export default function GovernmentDashboard() {
  const goBack = useGoBack();
  const [province, setProvince] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    getMyInfo()
      .then((res) => {
        const assignedProvince = res.data.result.assignedProvince;
        setProvince(assignedProvince);
        if (!assignedProvince) {
          setLoading(false);
          return;
        }
        return getRanking({ province: assignedProvince }).then((r) => setDestinations(r.data.result));
      })
      .catch((error) => setToast({ severity: "error", message: getErrorMessage(error, "Không tải được dữ liệu.") }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Box>
      <AppBar position="sticky" color="transparent" elevation={0} sx={{ bgcolor: "white", borderBottom: "1px solid #eee", ...STICKY_BELOW_NAV }}>
        <Toolbar>
          <IconButton onClick={goBack} sx={{ mr: 1 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Quản lý du lịch địa phương
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3 }}>
        {toast && (
          <Snackbar open autoHideDuration={4000} onClose={() => setToast(null)}>
            <Alert severity={toast.severity}>{toast.message}</Alert>
          </Snackbar>
        )}

        {loading ? (
          <CircularProgress />
        ) : !province ? (
          <Alert severity="warning">
            Tài khoản của bạn chưa được ADMIN phân công tỉnh/thành phố quản lý. Vui lòng liên hệ quản trị viên.
          </Alert>
        ) : (
          <>
            <Chip label={`Phạm vi quản lý: ${province}`} color="primary" sx={{ mb: 2 }} />
            {destinations.length === 0 ? (
              <Typography sx={{ color: "text.secondary" }}>Chưa có địa danh nào tại tỉnh này.</Typography>
            ) : (
              <Stack spacing={1.5}>
                {destinations.map((d) => (
                  <Box key={d.id} sx={{ p: 2, border: "1px solid #eee", borderRadius: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography sx={{ fontWeight: 700 }}>{d.name}</Typography>
                        <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                          ⭐ {d.averageRating} ({d.ratingCount} đánh giá)
                        </Typography>
                      </Box>
                      <Button size="small" onClick={() => setExpanded(expanded === d.id ? null : d.id)}>
                        {expanded === d.id ? "Ẩn đánh giá" : "Xem đánh giá"}
                      </Button>
                    </Stack>
                    {expanded === d.id && <ReviewsPanel destinationId={d.id} />}
                  </Box>
                ))}
              </Stack>
            )}
          </>
        )}
      </Container>
    </Box>
  );
}
