import { useEffect, useRef, useState } from "react";

const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

export default function SearchBar({ value, onChange, onSubmit, big = false, autoFocus = false, placeholder }) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);

  useEffect(() => () => recRef.current?.abort(), []);

  const toggleVoice = () => {
    if (!SR) {
      alert("Trình duyệt chưa hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge.");
      return;
    }
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = "vi-VN";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript).join(" ");
      onChange(text);
      if (e.results[e.results.length - 1].isFinal) onSubmit?.(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <form
      className={`search ${big ? "search-big" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
    >
      <span className="search-icon" aria-hidden>⌕</span>
      <input
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "Bạn muốn đến đâu? VD: biển tháng 6, Hội An, ruộng bậc thang…"}
        aria-label="Tìm điểm đến"
      />
      {value && (
        <button type="button" className="search-clear" onClick={() => onChange("")} aria-label="Xóa">×</button>
      )}
      <button type="button" className={`mic ${listening ? "on" : ""}`} onClick={toggleVoice} title="Nói điểm bạn muốn đến" aria-label="Tìm bằng giọng nói">
        {listening ? <span className="mic-wave" /> : "🎙"}
      </button>
      {big && <button type="submit" className="btn-primary">Khám phá</button>}
    </form>
  );
}
