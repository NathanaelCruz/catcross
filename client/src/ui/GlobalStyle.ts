import { createGlobalStyle } from "styled-components";

// Estilos globais aplicados uma vez na raiz do app.
export const GlobalStyle = createGlobalStyle`
  * { box-sizing: border-box; }

  body {
    margin: 0;
    font-family: system-ui, -apple-system, sans-serif;
    background: ${(p) => p.theme.colors.bg};
    color: ${(p) => p.theme.colors.text};
  }

  a { color: inherit; text-decoration: none; }
`;
