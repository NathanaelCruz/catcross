# CATCROSS

Roguelike 2D web de uma **gatinha frajola** (preta e branca) que luta contra monstrinhos.
O especial dela invoca **outro gato frajola** que ataca junto. Projeto de **aprendizado**:
priorizar entender os conceitos, usar libs gratuitas e assets prontos (ou o mínimo feito à mão)
para chegar em algo **jogável** o quanto antes, iterando aos poucos.

> Este arquivo é a fonte de verdade das decisões do projeto. Ao mudarmos de rumo, atualizamos aqui.

## Filosofia do projeto

- **Simples primeiro.** Cada iteração entrega algo que roda/joga. Nada de over-engineering.
- **Aprender fazendo.** Comentar o *porquê* de conceitos novos de game (game loop, cena, sprite, colisão).
- **Assets prontos e livres.** Usar sprites/áudio com licença livre (ex.: Kenney, itch.io CC0). Créditos em `ASSETS.md`.
- **Iterar.** É esperado que este arquivo e a estrutura mudem. Preferir o passo pequeno ao passo perfeito.

## Stack

**Frontend (`client/`)**
- **Vite** (build/dev) + **React 19** + **TypeScript**
- **Phaser 3** (`phaser@^3.90`) — engine 2D que roda o jogo dentro de um `<canvas>` embutido no React.
  - ⚠️ `npm i phaser` hoje instala Phaser **4** (novo, pouco tutorial). Fixar a **v3** de propósito.
- **styled-components** — UI *ao redor* do jogo (menus, HUD, telas). Não estiliza o canvas do Phaser.
- **react-router-dom** — navegação entre telas (Menu → Jogo → Game Over → Ranking).
- **@tanstack/react-query** — consumo da API (ranking, save de progresso).
- **Vitest** + **@testing-library/react** — testes.

**Backend (`server/`)**
- **Fastify** + **TypeScript** (executado com `tsx`) — API HTTP simples.
- **Prisma 6** — ORM type-safe sobre o Postgres (bom pra aprender modelagem).
  - ⚠️ Fixado na **v6** de propósito. `npm i prisma` traz a **v7**, que removeu `url` do schema
    e exige `prisma.config.ts` + driver adapter (novo, pouco tutorial). A v6 é a que casa com a doc/tutoriais.
- **PostgreSQL 17** — instalação **nativa no Windows** (não Docker). Serviço `postgresql-x64-17`
  rodando na porta `5432`. Banco do projeto: `catcross`. Superusuário `postgres` / senha `postgres` (local, dev).

**Ambiente (máquina de dev)**
- **Node 24 LTS** (instalado via winget em `C:\Program Files\nodejs`). Se o terminal ainda usar Node antigo,
  reabra o terminal — ou rode com `$env:Path = "C:\Program Files\nodejs;$env:Path"` antes do comando.
- O `npm` desta máquina bloqueia install-scripts por padrão (avisos `allow-scripts`). O Prisma 6 funcionou
  mesmo assim porque o CLI baixa os engines sob demanda; se algum pacote precisar de postinstall, rode o passo manualmente.

## Estrutura (alvo)

```
catcross/
├── CLAUDE.md
├── ASSETS.md              # créditos e licenças dos assets (a criar quando houver assets)
├── client/                # app Vite + React + Phaser  (✅ criado e rodando)
│   ├── src/
│   │   ├── main.tsx           # bootstrap React + router
│   │   ├── routes/            # telas React (menu, game over, ranking)
│   │   ├── game/              # tudo do Phaser
│   │   │   ├── PhaserGame.tsx     # componente React que monta/desmonta o jogo
│   │   │   ├── config.ts         # config do Phaser (tamanho, física, cenas)
│   │   │   ├── scenes/           # Boot, Preload, MainScene, UIScene...
│   │   │   ├── entities/         # Player (gata), Monster, SpecialCat...
│   │   │   └── systems/          # combate, spawn, especial
│   │   ├── ui/                # componentes styled-components (HUD, botões)
│   │   ├── api/               # cliente da API + hooks TanStack Query
│   │   └── assets/            # sprites, áudio (ou public/)
│   └── ... (vite/vitest configs)
└── server/                # Fastify + Prisma  (✅ criado e funcionando)
    ├── src/
    │   ├── index.ts           # app Fastify + rotas (/health, /ranking, POST /scores)
    │   └── prisma.ts          # instância única do Prisma Client
    ├── prisma/
    │   ├── schema.prisma      # modelos -> tabelas
    │   ├── seed.ts            # dados de exemplo
    │   └── migrations/        # histórico de migrations
    └── .env                   # DATABASE_URL (não comitar)
```

React cuida do que está **em volta** do jogo; Phaser cuida do que está **dentro** do canvas.
A ponte é `PhaserGame.tsx` (cria a instância do Phaser no mount, destrói no unmount).

## Comandos

O Postgres já roda como serviço do Windows (não precisa subir nada). Rode os comandos **de dentro** de cada pasta.

```powershell
# server/  (✅ pronto)
npm run dev                # Fastify em watch (http://localhost:3333)
npm run db:seed            # popula dados de exemplo
npm run prisma:migrate     # cria/atualiza tabelas a partir do schema
npm run prisma:studio      # UI web pra ver/editar o banco
npm run prisma:generate    # regenera o Prisma Client após mudar o schema

# client/  (a criar)
npm run dev                # Vite dev server
npm run build              # build de produção
npm run test               # Vitest
```

Rotas da API (server): `GET /health` · `GET /ranking?limit=10` (vencedores por tempo, depois por pontos) ·
`POST /scores` (body `{player, points, level?, wave?, won?, durationMs?}`).

## O jogo (conceito, v1)

- **Personagem:** a **Totoca**, gata frajola (preta e branca), fêmea. Move e ataca monstrinhos.
- **Especial:** invoca o irmão **Totoco** (gato frajola, olhos amarelos) como aliado temporário — tem cooldown.
- **Loop roguelike:** salas/ondas com monstrinhos → sobreviver → dificuldade sobe. Morreu, recomeça.
- **Meta v1 (jogável mínimo):** 1 tela, mover a gata, atacar, monstrinhos que perseguem, barra de vida,
  o especial funcionando, e uma tela de game over com o score.

## Convenções

- **TypeScript** em tudo. Componentes React em `PascalCase.tsx`; módulos utilitários em `camelCase.ts`.
- Lógica de jogo isolada em `game/` (não misturar regra de jogo com componente React).
- **Classes no Phaser, funções no React (de propósito).** O Phaser é orientado a classes: uma cena
  `extends Phaser.Scene` e o engine chama `preload/create/update`. Cenas guardam muito estado mutável
  de vida longa (`this.hp`, `this.cat`, timers) que muda a cada frame — a classe junta esse estado com
  os métodos que agem sobre ele. Já o React 19 usa componentes-função + hooks. Cada lado no idioma da sua lib.
- Nomes e comentários podem ser em PT-BR (é projeto de estudo); código/identificadores em inglês.
- Ao introduzir um conceito novo de game, comentar brevemente o que ele é.

## Roadmap (iterativo)

- [x] **0a. Backend** — `server` (Fastify + Prisma 6 + Postgres nativo) rodando; migration + seed + rotas de score OK.
- [x] **0b. Scaffold do client** — `client` (Vite + React + TS), Phaser 3, react-router, styled-components, Vitest. Build/typecheck/teste OK.
- [x] **1. Canvas vivo** — Phaser dentro do React; gata frajola (placeholder desenhado) se move com setas/WASD e não sai da tela.
- [x] **2. Combate básico** (faseado):
  - [x] 2.1 Monstrinho (sprite SVG) que **persegue** a gata (`physics.moveToObject`).
  - [x] 2.2 Colisão monstro↔gata tira **vida** (barra de HP no HUD, invencibilidade breve, shake).
  - [x] 2.3 **Ataque** da gata (espaço, área + cooldown) derrota o monstro, dá pontos e faz respawn.
  - [x] 2.4 Vida = 0 → **game over** com pontos e reinício (tecla R via `scene.restart()`).
- [x] **3. O especial** — tecla **E** invoca o irmão frajola (olhos amarelos) por 6s; ele persegue e ataca
  o monstro mais próximo (compartilha o dano da gata). Cooldown com indicador no HUD.
- [x] **4. Roguelike loop** — **ondas** via grupo de monstros; a cada onda mais inimigos, com mais HP e
  velocidade. Onda seguinte começa quando a atual é limpa.
- [x] **5. Níveis e upgrades (core roguelike):** pontos = **XP**; ao subir de nível o jogo pausa e mostra
  **3 upgrades aleatórios** (alcance, dano, HP+cura, cooldown de ataque, cooldown do especial, regeneração,
  velocidade) — escolha um e a build se acumula. Sobe vários níveis de uma vez? enfileira as escolhas.
- [x] **6. Integração front↔back** — no game over o React recebe o score (ponte via `registry`), tela de
  envio com nome (`useMutation`), POST na API e ranking atualizado (invalida a query). Verificado ponta a ponta.
- [ ] **7. Polimento** (em andamento):
  - [x] **Game over unificado** — só o painel React (mostra pontos/vitória, "Salvar no ranking" e
    "Jogar de novo"). O Phaser não desenha mais tela de fim nem usa a tecla R; o reinício vai por
    `PhaserGame.onReady({restart})` (ponte React→Phaser).
  - [x] **Balanceamento** (ver seção abaixo): spawn gradual, contador de inimigos, dano escalonado,
    tetos de upgrade, troca de arma, vitória no nível 50, ranking por tempo, 5s de respiro pós-upgrade.
  - [x] **Animações da gata:** piscar (troca pra `cat-blink.svg` por 130ms a cada ~3s), andar "de gatinho"
    (gingado + saltinho enquanto move) e a **arma na boca** (emoji que segue a Totoca conforme a arma atual).
  - [x] **Animação de vitória:** a gata dá um giro + pulinho e emojis sobem pela tela (`victoryFx`).
  - [x] **Fundo:** tile repetido via `tileSprite` atrás de tudo. **Muda a cada 10 níveis**
    (`floor.svg` = tier 0, `floor-1..5.svg` = tiers 1–5), com flash + aviso "Novo cenário!".
  - [x] **Áudio:** SFX 8-bit sintetizados (ataque, especial, dano, level-up, vitória, game over) + loop de
    fundo. Gerados por `client/scripts/gen-audio.mjs` (`node scripts/gen-audio.mjs` → `public/audio/*.wav`).
    Tecla **M** liga/desliga o som; a BGM é uma instância só (sobrevive ao `scene.restart`).
  - [x] **Variar monstros:** 3 tipos (`MONSTERS`) — básico (roxo), rápido/fraco (vermelho, `monster-fast.svg`)
    e tanque/forte (verde, `monster-tank.svg`). Rápido entra na onda 3, tanque na 5; cada um tem hp/velocidade/
    dano/escala próprios (guardados em `data` do sprite).
  - [x] **Chefe (nível 50):** gato laranja de armadura (`boss-cat.svg`) com som próprio, barra de HP no topo e
    HP igual ao da Totoca; derrotá-lo vence a run. **Pause (ESC)** e alcance de ataque maior também entraram.
  - [x] **Tela de título (`/intro`):** cena SVG animada (Totoca com espadinha na boca, o irmão **Totoco** atrás,
    céu + mato) com o título **"As aventuras de Totoca & Totoco · Catcross"** e uma musiquinha (`intro.wav`).
    O botão "Jogar" vai pra `/intro`; depois de ~7s (ou clique/ESPAÇO) entra na MainScene. Fluxo: **Menu → Intro → Jogo**.
  - [ ] **code-splitting** do Phaser (bundle ~1,5 MB): `lazy()` na rota do jogo.
  - [ ] mover o HUD pro React.

## Balanceamento (v1 — fácil de ajustar em `MainScene.ts`)

- **Vitória:** chegar ao **nível 50** (`WIN_LEVEL`) invoca o **CHEFE** (gato laranja de armadura, `boss-cat.svg`,
  som próprio `boss.wav`, HP = maxHp da Totoca naquele momento, barra de HP grande no topo). Derrotar o chefe
  = vitória, com animação de emojis subindo. Durante a luta não nascem monstros comuns.
- **Ataque:** alcance base 88; a arma **Marreta** usa `rangeMult` 0.9. O acerto (`damageMonstersInRange`) soma o
  **raio do corpo** do monstro (`displayWidth/2`) ao alcance, e o círculo visual para em 1.0× o alcance — assim o
  dano bate com o que aparece (antes o círculo passava do alcance e o teste era só centro-a-centro).
- **Pause:** tecla **ESC** pausa/despausa (congela e silencia o som); não pausa durante a escolha de upgrade.
- **Ranking:** vencedores primeiro, ordenados pelo **menor tempo** até o nível 50 (`durationMs`); o resto por pontos.
  A API guarda `level`, `won` e `durationMs` (migration `score_win_level_duration`).
- **Ondas (spawn gradual):** cada onda tem um total a derrotar (`4 + n`); os slimes nascem aos poucos mantendo
  no máximo `maxConcurrent` vivos (`base 1` nas ondas <5, `base 2` nas ≥5; sobe +1 a cada 3 mortes, teto 6).
  HUD mostra "faltam X". Entre ondas há uma **contagem regressiva** ("Próxima onda em 3…"), `WAVE_COUNTDOWN` 3s,
  que respeita o respiro de **5s** pós-upgrade (`SPAWN_DELAY_AFTER_UPGRADE`) — aí a contagem mostra 5, 4, 3, 2, 1.
- **Dano dos monstros:** 5 até a onda 5; 10 da 6 à 29; 15 da onda 30 em diante.
- **Upgrades com teto** (`CAP`): quando um status chega no limite (ex.: dano 120, alcance 170, HP 320,
  regen 16, velocidade 360; pisos: cooldown de ataque 150ms, do especial 500ms), aquele upgrade some das opções.
- **Armas:** upgrade "Trocar arma" alterna entre Garra / Chicote / Marreta / Rajada (mexem em alcance, dano e cooldown).

> Nota: começamos pelo backend porque você quis ver o Prisma configurado. A ordem "natural" de um jogo
> seria o client primeiro (itens 1–4), mas o backend já está pronto e esperando a integração no item 5.

## Notas de dev

- **HMR e múltiplas instâncias do Phaser:** editar muito o código do jogo pode empilhar várias instâncias do
  Phaser em dev (o cleanup do HMR nem sempre destrói a anterior). Sintoma: comportamento "duplicado"/confuso.
  Solução: **F5** (reload completo) volta a ter uma instância só. Não afeta produção (sem HMR).
- Para rodar com o Node certo em terminal já aberto: `$env:Path = "C:\Program Files\nodejs;$env:Path"`
  antes do comando (ou abra um terminal novo).

## Decisões registradas

- **Phaser 3 (não Godot):** Godot é ótimo, mas é engine standalone (GDScript/WASM) e descartaria o stack
  web escolhido (Vite/React/styled/router/TanStack). Phaser roda dentro do app web. Godot fica como
  opção futura se quisermos largar o mundo web.
- **Postgres desde já:** back-end simples com Fastify+Prisma para salvar scores/ranking.
- **Postgres nativo (não Docker):** Docker/WSL2 não estavam instalados; havia um PostgreSQL 17 nativo já rodando.
  Optamos por usá-lo direto (mais leve) em vez de instalar Docker só pra um banco.
- **Prisma 6 (não 7):** a v7 removeu `url` do schema e exige `prisma.config.ts` + driver adapter (novo, pouco
  material). Para aprender, a v6 (formato clássico, muito tutorial) é melhor.
- **Node 24 LTS:** o Node 18 da máquina era antigo demais para o stack (Vite 8/Vitest 4 exigem Node 20+).
