import Phaser from "phaser";
import { MainScene } from "./scenes/MainScene";

// Configuração da instância do Phaser. `parent` é o <div> do React onde o
// canvas do jogo será injetado.
export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO, // WebGL se disponível, senão Canvas
    parent,
    width: 800,
    height: 600,
    backgroundColor: "#20203a",
    physics: {
      default: "arcade",
      arcade: { debug: false }, // troque para true pra ver as "caixas" de colisão
    },
    scene: [MainScene],
  };
}
