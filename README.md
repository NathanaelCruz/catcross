# 🐈‍⬛ Catcross — As aventuras de Totoca & Totoco

Roguelike 2D web de uma **gatinha frajola** (a **Totoca**, preta e branca) que luta contra
monstrinhos. O especial dela invoca o irmão **Totoco** pra atacar junto. É um **projeto de
aprendizado**: o foco é entender os conceitos de game (game loop, cenas, sprites, colisão,
ondas, upgrades) usando libs gratuitas e assets simples feitos à mão.

> A fonte de verdade das decisões técnicas do projeto está em [`CLAUDE.md`](CLAUDE.md).

## ✨ O que tem no jogo

- Move a Totoca (setas/WASD) e ataca em área (espaço), com **troca de arma** (garra, chicote, marreta, rajada).
- **Especial (E):** invoca o Totoco (olhos amarelos) por alguns segundos pra ajudar a limpar a tela.
- **Ondas** com dificuldade crescente e **spawn gradual** (os monstros vêm aos poucos), com contador de quantos faltam.
- **3 tipos de monstro:** básico, rápido/fraco e tanque/forte.
- **Níveis e upgrades:** os pontos viram XP; ao subir de nível você escolhe **1 de 3 melhorias** aleatórias
  (dano, alcance, vida, cooldowns, regeneração, velocidade, arma) — a build se acumula.
- **Chefe no nível 50:** um gato laranja de armadura com barra de HP e som próprio; derrotá-lo **vence a run**.
- **Cenário muda a cada 10 níveis**, **pause (ESC)**, **áudio 8-bit** (M liga/desliga) e uma **tela de título** animada.
- **Ranking** salvo no backend: vencedores primeiro, ordenados pelo menor tempo até o nível 50.

## 🧰 Stack

**Client (`client/`)** — Vite + React 19 + TypeScript · **Phaser 3** (o jogo dentro do `<canvas>`) ·
styled-components (UI ao redor) · react-router-dom · @tanstack/react-query · Vitest.

**Server (`server/`)** — Fastify + TypeScript · **Prisma 6** · PostgreSQL.

> A regra do projeto: **React cuida do que está em volta** (menu, HUD, telas) e
> **Phaser cuida do que está dentro do canvas** (a gata, monstros, o especial).

## 🚀 Como rodar

**Pré-requisitos:** Node 20+ (recomendado 24 LTS) e um PostgreSQL rodando.

### 1. Banco + API (`server/`)

```bash
cd server
npm install
cp .env.example .env          # ajuste a DATABASE_URL se precisar
npm run prisma:migrate        # cria as tabelas
npm run db:seed               # (opcional) dados de exemplo
npm run dev                   # API em http://localhost:3333
```

### 2. Jogo (`client/`)

```bash
cd client
npm install
npm run dev                   # jogo em http://localhost:5173
```

Abra `http://localhost:5173`, clique em **Jogar** e divirta-se. O ranking só funciona com a API no ar.

## 🎮 Controles

| Tecla | Ação |
|-------|------|
| Setas / WASD | mover |
| Espaço | atacar |
| E | especial (invoca o Totoco) |
| ESC | pausar |
| M | liga/desliga o som |

## 📁 Estrutura

```
catcross/
├── client/   # Vite + React + Phaser (o jogo e a UI)
│   ├── src/game/     # tudo do Phaser (cena, config, ponte com o React)
│   ├── src/routes/   # telas React (menu, intro, jogo, ranking)
│   ├── src/ui/        # styled-components
│   ├── src/api/       # cliente + hooks TanStack Query
│   └── public/        # sprites (SVG), tiles e áudio
└── server/   # Fastify + Prisma (API de scores/ranking)
    ├── src/           # app + rotas
    └── prisma/        # schema, migrations, seed
```

## 🎨 Assets

Os sprites (SVG) e o áudio (8-bit, gerado por `client/scripts/gen-audio.mjs`) foram feitos à mão
para o projeto. Detalhes em [`ASSETS.md`](ASSETS.md).

## 📄 Licença

[MIT](LICENSE) © 2026 Nathanael Cruz.
