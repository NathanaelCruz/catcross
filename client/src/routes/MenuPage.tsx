import { Screen, Title, Subtitle, ButtonLink } from "../ui/components";

export function MenuPage() {
  return (
    <Screen>
      <Title>Catcross</Title>
      <Subtitle>Uma gata frajola contra os monstrinhos 🐈‍⬛</Subtitle>
      <ButtonLink to="/intro">Jogar</ButtonLink>
      <ButtonLink to="/ranking">Ranking</ButtonLink>
    </Screen>
  );
}
