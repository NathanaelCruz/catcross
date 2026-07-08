import { useRef, useState } from "react";
import { PhaserGame, type GameControls } from "../game/PhaserGame";
import type { GameResult } from "../game/types";
import { ButtonLink } from "../ui/components";
import { ScoreSubmit } from "./ScoreSubmit";

export function GamePage() {
  // Guarda o resultado da última partida (+ um id pra forçar uma tela nova a cada fim).
  const [result, setResult] = useState<{ data: GameResult; id: number } | null>(null);
  // Controles do jogo (reiniciar), entregues pelo PhaserGame.
  const controlsRef = useRef<GameControls | null>(null);

  function handleGameOver(data: GameResult) {
    setResult((prev) => ({ data, id: (prev?.id ?? 0) + 1 }));
  }

  // Fluxo único de reinício: reinicia o Phaser E fecha o painel.
  function playAgain() {
    controlsRef.current?.restart();
    setResult(null);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: 16 }}>
      {/* React cuida do que está EM VOLTA (botão voltar)... */}
      <ButtonLink to="/">← Menu</ButtonLink>
      {/* ...e o Phaser cuida do que está DENTRO do canvas. */}
      <PhaserGame onGameOver={handleGameOver} onReady={(c) => (controlsRef.current = c)} />

      {/* Tela ÚNICA de fim de jogo (React) por cima do canvas. */}
      {result && <ScoreSubmit key={result.id} result={result.data} onPlayAgain={playAgain} />}
    </div>
  );
}
