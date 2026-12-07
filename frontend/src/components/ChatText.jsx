import { useNavigate } from "react-router-dom";
import { Link } from "@mui/material";
import { useNavigation } from "./NavigationProvider";

// Link bài viết [nhãn](/provinces/...), link chỉ đường [nhãn](/navigate?q=...) hoặc chữ đậm **...**
const TOKEN_PATTERN = /\[([^\]]+)\]\((\/(?:provinces\/|navigate\?q=)[^)\s]+)\)|\*\*([^*]+?)\*\*/g;

// Gạch đầu dòng "* " / "- " -> "• "; bỏ tiêu đề markdown "## ".
function cleanLines(text) {
  return text
    .replace(/^[ \t]*[*-][ \t]+/gm, "• ")
    .replace(/^#{1,6}[ \t]+/gm, "");
}

// Hiển thị tin nhắn chatbot: **đậm**, gạch đầu dòng và link mở bài viết.
export default function ChatText({ text, onNavigate }) {
  const navigate = useNavigate();
  const { openNavigation } = useNavigation();
  const source = cleanLines(text || "");
  const parts = [];
  let last = 0;
  let match;
  TOKEN_PATTERN.lastIndex = 0;
  while ((match = TOKEN_PATTERN.exec(source)) !== null) {
    if (match.index > last) parts.push(source.slice(last, match.index));
    if (match[3] !== undefined) {
      parts.push(<strong key={match.index}>{match[3]}</strong>);
    } else {
      const [, label, path] = match;
      parts.push(
        <Link
          key={match.index}
          component="button"
          type="button"
          underline="always"
          onClick={() => {
            if (path.startsWith("/navigate?q=")) {
              // Chỉ đường: mở hộp thoại dùng chung (điểm xuất phát lấy từ hồ sơ trong trình duyệt)
              openNavigation({
                name: label.replace(/^Chỉ đường đến\s+/, ""),
                query: decodeURIComponent(path.slice("/navigate?q=".length)),
              });
              return;
            }
            if (onNavigate) onNavigate();
            navigate(path);
          }}
          sx={{ fontWeight: 600, textAlign: "left", verticalAlign: "baseline" }}
        >
          {label}
        </Link>
      );
    }
    last = match.index + match[0].length;
  }
  if (last < source.length) parts.push(source.slice(last));
  return <>{parts}</>;
}
