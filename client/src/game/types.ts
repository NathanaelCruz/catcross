// Resultado de uma partida, enviado do Phaser para o React no fim do jogo.
export type GameResult = {
  points: number;
  level: number;
  wave: number;
  won: boolean; // chegou ao nível 50?
  durationMs: number | null; // tempo até vencer (só quando won)
};
