import { useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { Panel, Title, Subtitle } from "../ui/components";
import { useSubmitScore } from "../api/useSubmitScore";
import type { GameResult } from "../game/types";

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(10, 10, 20, 0.45);
  z-index: 10;
`;

const Column = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: stretch;
`;

const Input = styled.input`
  padding: 12px 14px;
  border-radius: ${(p) => p.theme.radius};
  border: 2px solid ${(p) => p.theme.colors.primary};
  background: ${(p) => p.theme.colors.bg};
  color: ${(p) => p.theme.colors.text};
  font-size: 16px;
`;

const Button = styled.button`
  padding: 12px 18px;
  border: none;
  border-radius: ${(p) => p.theme.radius};
  background: ${(p) => p.theme.colors.primary};
  color: #fff;
  font-weight: 600;
  font-size: 16px;
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const LinkButton = styled(Link)`
  text-align: center;
  padding: 10px;
  color: ${(p) => p.theme.colors.accent};
  font-weight: 600;
`;

type Props = {
  result: GameResult;
  onPlayAgain: () => void;
};

export function ScoreSubmit({ result, onPlayAgain }: Props) {
  const [player, setPlayer] = useState("");
  const submit = useSubmitScore();

  const heading = result.won ? "🏆 Você venceu!" : "Game Over";
  const detail = result.won
    ? `Nível ${result.level} em ${((result.durationMs ?? 0) / 1000).toFixed(1)}s — ${result.points} pts`
    : `Pontos: ${result.points} — Nível ${result.level}`;

  if (submit.isSuccess) {
    return (
      <Overlay>
        <Panel>
          <Column>
            <Title>Salvo! 🐾</Title>
            <Subtitle>Seu resultado entrou no ranking.</Subtitle>
            <LinkButton to="/ranking">Ver ranking →</LinkButton>
            <Button onClick={onPlayAgain}>Jogar de novo</Button>
          </Column>
        </Panel>
      </Overlay>
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = player.trim();
    if (!name) return;
    submit.mutate({
      player: name,
      points: result.points,
      level: result.level,
      wave: result.wave,
      won: result.won,
      durationMs: result.durationMs,
    });
  }

  return (
    <Overlay>
      <Panel>
        <Column>
          <Title>{heading}</Title>
          <Subtitle>{detail}</Subtitle>
          <form onSubmit={handleSubmit}>
            <Column>
              <Input
                value={player}
                onChange={(e) => setPlayer(e.target.value)}
                placeholder="Seu nome"
                maxLength={30}
                autoFocus
              />
              <Button type="submit" disabled={submit.isPending || !player.trim()}>
                {submit.isPending ? "Salvando…" : "Salvar no ranking"}
              </Button>
            </Column>
          </form>
          {submit.isError && <Subtitle>Erro ao salvar. O servidor (server/) está rodando?</Subtitle>}
          <Button onClick={onPlayAgain}>Jogar de novo</Button>
        </Column>
      </Panel>
    </Overlay>
  );
}
