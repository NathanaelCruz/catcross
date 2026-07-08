import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { createGameConfig } from "./config";
import type { GameResult } from "./types";

// Controles que o Phaser entrega ao React (ex.: reiniciar a partida).
export type GameControls = { restart: () => void };

type PhaserGameProps = {
  // Chamado pela cena quando a partida acaba (morte ou vitória), com o resultado.
  onGameOver?: (result: GameResult) => void;
  // Chamado uma vez quando o jogo está pronto, entregando os controles ao React.
  onReady?: (controls: GameControls) => void;
};

// A PONTE React <-> Phaser (nos dois sentidos).
export function PhaserGame({ onGameOver, onReady }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  // Refs pra sempre usar a versão mais recente dos callbacks sem recriar o jogo.
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const game = new Phaser.Game(createGameConfig(containerRef.current));
    // Phaser -> React: a cena chama isto no fim da partida.
    game.registry.set("onGameOver", (result: GameResult) => onGameOverRef.current?.(result));
    gameRef.current = game;

    // React -> Phaser: entrega o controle de reinício.
    onReadyRef.current?.({
      restart: () => {
        const scene = game.scene.getScene("MainScene");
        scene?.scene.restart();
      },
    });

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return <div ref={containerRef} />;
}
