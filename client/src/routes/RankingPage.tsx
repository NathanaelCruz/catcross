import { Screen, Title, Panel, ButtonLink, Subtitle } from "../ui/components";
import { useRanking } from "../api/useRanking";

// Formata o texto de cada linha do ranking.
function describe(s: {
  player: string;
  points: number;
  level: number;
  won: boolean;
  durationMs: number | null;
}): string {
  if (s.won && s.durationMs != null) {
    return `🏆 ${s.player} — venceu em ${(s.durationMs / 1000).toFixed(1)}s (${s.points} pts)`;
  }
  return `${s.player} — nível ${s.level} · ${s.points} pts`;
}

export function RankingPage() {
  const { data, isLoading, isError } = useRanking();

  return (
    <Screen>
      <Title>Ranking</Title>
      <Subtitle>Vencedores primeiro (nível 50), do mais rápido ao mais lento.</Subtitle>

      {isLoading && <Subtitle>Carregando…</Subtitle>}
      {isError && <Subtitle>Não consegui falar com a API. O servidor (server/) está rodando?</Subtitle>}

      {data && (
        <Panel>
          {data.length === 0 && <Subtitle>Ainda não há placares.</Subtitle>}
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            {data.map((s) => (
              <li key={s.id}>{describe(s)}</li>
            ))}
          </ol>
        </Panel>
      )}

      <ButtonLink to="/">← Menu</ButtonLink>
    </Screen>
  );
}
