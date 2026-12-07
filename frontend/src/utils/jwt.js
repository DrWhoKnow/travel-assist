// Giải mã phần payload của JWT (không verify chữ ký — chỉ dùng để đọc claim ở phía client cho mục đích hiển thị UI).
export const decodeJwtPayload = (token) => {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(normalized)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );
    return JSON.parse(json);
  } catch (e) {
    return null;
  }
};

export const getRolesFromToken = (token) => {
  const payload = decodeJwtPayload(token);
  const scope = payload?.scope || "";
  return scope
    .split(" ")
    .filter((s) => s.startsWith("ROLE_"))
    .map((s) => s.replace("ROLE_", ""));
};

export const getUserIdFromToken = (token) => {
  const payload = decodeJwtPayload(token);
  return payload?.sub || null;
};
