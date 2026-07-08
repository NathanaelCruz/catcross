// Paleta e valores de design do jogo. Um só lugar pra mudar as cores.
export const theme = {
  colors: {
    bg: "#14141f",
    panel: "#1e1e2e",
    text: "#e6e6f0",
    muted: "#a0a0b8",
    primary: "#7c6cff",
    accent: "#ff7ca8",
  },
  radius: "12px",
} as const;

export type AppTheme = typeof theme;
