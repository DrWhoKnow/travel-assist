import { useEffect, useState } from "react";
import { STICKY_BELOW_NAV } from "../../components/SiteNavBar";
import {
  AppBar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Snackbar,
  Alert,
  Stack,
  Tab,
  Tabs,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import useGoBack from "../../hooks/useGoBack";
import DeleteIcon from "@mui/icons-material/Delete";
import {
  approveRoleUpgradeRequest,
  deleteUser,
  getAuditLogs,
  getRoleUpgradeRequests,
  getRoles,
  getUsers,
  rejectRoleUpgradeRequest,
  updateUser,
} from "../../services/adminService";
import { getErrorMessage } from "../../utils/errorMessage";
import { getCurrentUserId } from "../../services/authenticationService";

const ALL_ROLES = ["USER", "BUSINESS", "GOVERNMENT", "ADMIN"];

function AccountsTab() {
  const [keyword, setKeyword] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const currentUserId = getCurrentUserId();

  const load = (kw) => {
    setLoading(true);
    getUsers(kw)
      .then((res) => setUsers(res.data.result))
      .catch((error) => setToast({ severity: "error", message: getErrorMessage(error, "Không tải được danh sách tài khoản.") }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleRole = async (user, role, checked) => {
    const currentRoles = user.roles.map((r) => r.name);
    const nextRoles = checked ? [...currentRoles, role] : currentRoles.filter((r) => r !== role);
    try {
      await updateUser(user.id, { roles: nextRoles });
      setToast({ severity: "success", message: "Đã cập nhật vai trò." });
      load(keyword);
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không cập nhật được vai trò.") });
    }
  };

  const toggleEnabled = async (user) => {
    try {
      await updateUser(user.id, { enabled: !user.enabled });
      setToast({ severity: "success", message: !user.enabled ? "Đã mở khoá tài khoản." : "Đã khoá tài khoản." });
      load(keyword);
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không cập nhật được trạng thái.") });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.id);
      setToast({ severity: "success", message: `Đã xoá tài khoản ${deleteTarget.username}.` });
      load(keyword);
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không xoá được tài khoản.") });
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <Box>
      {toast && (
        <Snackbar open autoHideDuration={4000} onClose={() => setToast(null)}>
          <Alert severity={toast.severity}>{toast.message}</Alert>
        </Snackbar>
      )}
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Tìm theo username/email..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load(keyword)}
        />
        <Button variant="contained" onClick={() => load(keyword)}>
          Tìm
        </Button>
      </Stack>

      {loading ? (
        <CircularProgress />
      ) : (
        <Stack spacing={1.5}>
          {users.map((u) => {
            const userRoles = u.roles.map((r) => r.name);
            return (
              <Box key={u.id} sx={{ p: 2, border: "1px solid #eee", borderRadius: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{u.username}</Typography>
                    <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{u.email}</Typography>
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip
                      label={u.enabled ? "Đang hoạt động" : "Đã khoá"}
                      color={u.enabled ? "success" : "default"}
                      size="small"
                      onClick={() => toggleEnabled(u)}
                      sx={{ cursor: "pointer" }}
                    />
                    <IconButton
                      size="small"
                      color="error"
                      disabled={u.id === currentUserId}
                      title={u.id === currentUserId ? "Không thể xoá tài khoản của chính mình" : "Xoá tài khoản"}
                      onClick={() => setDeleteTarget(u)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  {ALL_ROLES.map((role) => (
                    <FormControlLabel
                      key={role}
                      control={
                        <Checkbox
                          size="small"
                          checked={userRoles.includes(role)}
                          onChange={(e) => toggleRole(u, role, e.target.checked)}
                        />
                      }
                      label={role}
                    />
                  ))}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      )}

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Xoá tài khoản?</DialogTitle>
        <DialogContent>
          Bạn có chắc muốn xoá vĩnh viễn tài khoản <strong>{deleteTarget?.username}</strong>? Hành động này
          không thể hoàn tác.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Huỷ</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Xoá
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function UpgradeRequestsTab() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const load = () => {
    setLoading(true);
    getRoleUpgradeRequests()
      .then((res) => setRequests(res.data.result))
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const approve = async (id) => {
    try {
      await approveRoleUpgradeRequest(id);
      setToast({ severity: "success", message: "Đã phê duyệt." });
      load();
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không phê duyệt được.") });
    }
  };

  const reject = async (id) => {
    try {
      await rejectRoleUpgradeRequest(id, "Không đủ điều kiện");
      setToast({ severity: "success", message: "Đã từ chối." });
      load();
    } catch (error) {
      setToast({ severity: "error", message: getErrorMessage(error, "Không từ chối được.") });
    }
  };

  if (loading) return <CircularProgress />;

  return (
    <Box>
      {toast && (
        <Snackbar open autoHideDuration={4000} onClose={() => setToast(null)}>
          <Alert severity={toast.severity}>{toast.message}</Alert>
        </Snackbar>
      )}
      {requests.length === 0 ? (
        <Typography sx={{ color: "text.secondary" }}>Không có yêu cầu nào.</Typography>
      ) : (
        <Stack spacing={1.5}>
          {requests.map((r) => (
            <Box key={r.id} sx={{ p: 2, border: "1px solid #eee", borderRadius: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography sx={{ fontWeight: 700 }}>
                    {r.username || r.userId} → {r.requestedRole}
                  </Typography>
                  {r.note && <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{r.note}</Typography>}
                  <Chip label={r.status} size="small" sx={{ mt: 0.5 }} />
                </Box>
                {r.status === "PENDING" && (
                  <Stack direction="row" spacing={1}>
                    <Button size="small" variant="contained" onClick={() => approve(r.id)}>
                      Duyệt
                    </Button>
                    <Button size="small" variant="outlined" color="error" onClick={() => reject(r.id)}>
                      Từ chối
                    </Button>
                  </Stack>
                )}
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}

function RolesTab() {
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    getRoles()
      .then((res) => setRoles(res.data.result))
      .catch(() => setRoles([]));
  }, []);

  return (
    <Stack spacing={1.5}>
      {roles.map((r) => (
        <Box key={r.name} sx={{ p: 2, border: "1px solid #eee", borderRadius: 2 }}>
          <Typography sx={{ fontWeight: 700 }}>{r.name}</Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 0.5 }}>{r.description}</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap">
            {(r.permissions || []).map((p) => (
              <Chip key={p.name} label={p.name} size="small" />
            ))}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

function AuditLogTab() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    getAuditLogs()
      .then((res) => setLogs(res.data.result))
      .catch(() => setLogs([]));
  }, []);

  return (
    <Stack spacing={1}>
      {logs.map((l) => (
        <Box key={l.id} sx={{ p: 1.5, borderBottom: "1px solid #eee", fontSize: 13 }}>
          <strong>{l.action}</strong> — actor: {l.actorUserId} {l.targetUserId ? `→ target: ${l.targetUserId}` : ""}
          {l.detail ? ` (${l.detail})` : ""}
          <br />
          <span style={{ color: "#888" }}>{l.createdDate}</span>
        </Box>
      ))}
    </Stack>
  );
}

export default function AdminDashboard() {
  const goBack = useGoBack();
  const [tab, setTab] = useState(0);

  return (
    <Box>
      <AppBar position="sticky" color="transparent" elevation={0} sx={{ bgcolor: "white", borderBottom: "1px solid #eee", ...STICKY_BELOW_NAV }}>
        <Toolbar>
          <IconButton onClick={goBack} sx={{ mr: 1 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Quản trị hệ thống
          </Typography>
        </Toolbar>
        <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ px: 2 }}>
          <Tab label="Tài khoản" />
          <Tab label="Yêu cầu nâng cấp" />
          <Tab label="Vai trò & quyền" />
          <Tab label="Lịch sử hoạt động" />
        </Tabs>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3 }}>
        {tab === 0 && <AccountsTab />}
        {tab === 1 && <UpgradeRequestsTab />}
        {tab === 2 && <RolesTab />}
        {tab === 3 && <AuditLogTab />}
      </Container>
    </Box>
  );
}
