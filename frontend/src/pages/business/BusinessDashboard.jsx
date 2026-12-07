import { useEffect, useState } from "react";
import { STICKY_BELOW_NAV } from "../../components/SiteNavBar";
import {
  Alert,
  AppBar,
  Box,
  Button,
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
import { getMyInfo, updateProfile } from "../../services/userService";
import { getMyDestinations, getRatings, replyToRating, deleteRating } from "../../services/searchService";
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

function BusinessProfileForm() {
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMyInfo().then((res) => {
      setBusinessName(res.data.result.businessName || "");
      setBusinessDescription(res.data.result.businessDescription || "");
    });
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await updateProfile({ businessName, businessDescription });
      setToast({ severity: "success", message: "Đã lưu hồ sơ doanh nghiệp." });
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không lưu được hồ sơ.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ p: 2, border: "1px solid #eee", borderRadius: 2, mb: 3 }}>
      {toast && (
        <Snackbar open autoHideDuration={4000} onClose={() => setToast(null)}>
          <Alert severity={toast.severity}>{toast.message}</Alert>
        </Snackbar>
      )}
      <Typography sx={{ fontWeight: 700, mb: 1 }}>Hồ sơ doanh nghiệp</Typography>
      <Stack spacing={1.5}>
        <TextField
          label="Tên doanh nghiệp"
          size="small"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          fullWidth
        />
        <TextField
          label="Mô tả"
          size="small"
          value={businessDescription}
          onChange={(e) => setBusinessDescription(e.target.value)}
          multiline
          minRows={2}
          fullWidth
        />
        <Button variant="contained" onClick={save} disabled={saving} sx={{ alignSelf: "flex-start" }}>
          Lưu
        </Button>
      </Stack>
    </Box>
  );
}

export default function BusinessDashboard() {
  const goBack = useGoBack();
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    getMyDestinations()
      .then((res) => setDestinations(res.data.result))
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
            Quản lý doanh nghiệp
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3 }}>
        {toast && (
          <Snackbar open autoHideDuration={4000} onClose={() => setToast(null)}>
            <Alert severity={toast.severity}>{toast.message}</Alert>
          </Snackbar>
        )}

        <BusinessProfileForm />

        <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Địa danh của bạn</Typography>
        {loading ? (
          <CircularProgress />
        ) : destinations.length === 0 ? (
          <Typography sx={{ color: "text.secondary" }}>
            Chưa có địa danh nào được gán cho doanh nghiệp của bạn. Vui lòng liên hệ quản trị viên để được gán quyền
            sở hữu.
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {destinations.map((d) => (
              <Box key={d.id} sx={{ p: 2, border: "1px solid #eee", borderRadius: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{d.name}</Typography>
                    <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                      {d.province} — ⭐ {d.averageRating} ({d.ratingCount} đánh giá)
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
      </Container>
    </Box>
  );
}
