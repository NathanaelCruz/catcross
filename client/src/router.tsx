import { createBrowserRouter } from "react-router-dom";
import { MenuPage } from "./routes/MenuPage";
import { IntroPage } from "./routes/IntroPage";
import { GamePage } from "./routes/GamePage";
import { RankingPage } from "./routes/RankingPage";

// Mapa de telas do app. Cada path renderiza um componente.
export const router = createBrowserRouter([
  { path: "/", element: <MenuPage /> },
  { path: "/intro", element: <IntroPage /> },
  { path: "/game", element: <GamePage /> },
  { path: "/ranking", element: <RankingPage /> },
]);
