import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "styled-components";
import { MenuPage } from "./MenuPage";
import { theme } from "../ui/theme";

// Teste bem simples: a tela de menu mostra o título e os botões.
// MenuPage usa <Link> (precisa de um Router) e o tema (precisa do ThemeProvider).
test("mostra o título e os botões do menu", () => {
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <MenuPage />
      </MemoryRouter>
    </ThemeProvider>,
  );

  expect(screen.getByRole("heading", { name: "Catcross" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Jogar" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ranking" })).toBeInTheDocument();
});
