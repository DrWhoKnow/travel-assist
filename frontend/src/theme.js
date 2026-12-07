import { createTheme, alpha } from "@mui/material/styles";

// Design tokens — "Ngọc bích & hoàng hôn": jade teal + warm sunset amber on a rice-paper canvas.
export const tokens = {
  jade: "#0F6B63",
  jadeLight: "#2E9488",
  jadeDark: "#0A4A45",
  ink: "#0E2226",
  sunset: "#F2A541",
  coral: "#E4572E",
  paper: "#FAF8F3",
  line: "rgba(14, 34, 38, 0.10)",
};

export const FONT_BODY = "'Be Vietnam Pro', 'Segoe UI', Roboto, sans-serif";
export const FONT_DISPLAY = "'Fraunces', 'Be Vietnam Pro', Georgia, serif";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: tokens.jade, light: tokens.jadeLight, dark: tokens.jadeDark, contrastText: "#fff" },
    secondary: { main: tokens.sunset, contrastText: "#2A1A05" },
    background: { default: tokens.paper, paper: "#ffffff" },
    text: { primary: "#14262B", secondary: "#55666B" },
    divider: tokens.line,
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: FONT_BODY,
    h1: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: "-0.02em" },
    h2: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: "-0.02em" },
    h3: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.15 },
    h4: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: "-0.015em", lineHeight: 1.2 },
    h5: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: "-0.01em" },
    h6: { fontFamily: FONT_BODY, fontWeight: 700, letterSpacing: "-0.005em" },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
    body1: { lineHeight: 1.7 },
    body2: { lineHeight: 1.65 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { scrollBehavior: "smooth" },
        body: { backgroundColor: tokens.paper, color: "#14262B" },
        "::selection": { background: alpha(tokens.sunset, 0.45) },
        "*:focus-visible": { outline: `2px solid ${tokens.jadeLight}`, outlineOffset: 2 },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important" },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 20, transition: "transform .18s ease, box-shadow .18s ease, background-color .18s ease" },
        sizeLarge: { paddingBlock: 11, paddingInline: 28, fontSize: "1rem" },
        contained: {
          "&:hover": { transform: "translateY(-1px)", boxShadow: `0 8px 20px ${alpha(tokens.jade, 0.28)}` },
        },
        containedSecondary: {
          "&:hover": { boxShadow: `0 8px 20px ${alpha(tokens.sunset, 0.45)}`, backgroundColor: "#f7b45c" },
        },
        outlined: { borderWidth: 1.5, "&:hover": { borderWidth: 1.5, transform: "translateY(-1px)" } },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: `1px solid ${tokens.line}`,
          boxShadow: "0 1px 2px rgba(14,34,38,.04), 0 8px 24px rgba(14,34,38,.05)",
          transition: "transform .25s ease, box-shadow .25s ease",
        },
      },
    },
    MuiPaper: {
      styleOverrides: { rounded: { borderRadius: 18 } },
    },
    MuiTextField: { defaultProps: { variant: "outlined" } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: "#fff",
          "& fieldset": { borderColor: "rgba(14,34,38,.16)" },
          "&:hover fieldset": { borderColor: "rgba(14,34,38,.32)" },
          "&.Mui-focused fieldset": { borderColor: tokens.jade, borderWidth: 2 },
        },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiAppBar: { defaultProps: { elevation: 0 } },
    MuiMenu: { styleOverrides: { paper: { borderRadius: 14, border: `1px solid ${tokens.line}` } } },
    MuiTooltip: { styleOverrides: { tooltip: { borderRadius: 8, fontSize: 12 } } },
  },
});

export default theme;
