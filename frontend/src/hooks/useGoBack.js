import { useNavigate } from "react-router-dom";

const HOME_ROUTE = "/";

/**
 * Trả về hàm xử lý cho nút "Quay lại": quay về trang vừa truy cập trước đó bằng lịch sử
 * điều hướng của trình duyệt (navigate(-1)). Nếu người dùng vào thẳng trang hiện tại (không có
 * lịch sử điều hướng nội bộ trong app), chuyển về trang chủ thay vì rời khỏi website.
 *
 * React Router v6 lưu "idx" (vị trí trong lịch sử) vào window.history.state — idx > 0 nghĩa là
 * đã có ít nhất 1 lần điều hướng trong app trước đó, nên navigate(-1) là an toàn.
 */
export default function useGoBack(fallback = HOME_ROUTE) {
  const navigate = useNavigate();

  return () => {
    const hasInternalHistory = window.history.state && window.history.state.idx > 0;
    if (hasInternalHistory) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };
}
