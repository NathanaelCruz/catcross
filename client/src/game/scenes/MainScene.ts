import Phaser from "phaser";
import type { GameResult } from "../types";

// Status da gata que os UPGRADES modificam ao longo da run.
type Stats = {
  speed: number;
  attackRange: number;
  attackDamage: number;
  attackCooldown: number;
  maxHp: number;
  specialCooldown: number;
  lifeRegen: number; // vida por segundo (passiva)
};

function baseStats(): Stats {
  return {
    speed: 220,
    attackRange: 88,
    attackDamage: 20,
    attackCooldown: 400,
    maxHp: 100,
    specialCooldown: 3000,
    lifeRegen: 0,
  };
}

// Tetos/pisos: quando um status chega no limite, o upgrade dele para de aparecer.
const CAP = {
  attackDamage: 120,
  attackRange: 170,
  maxHp: 320,
  attackCooldown: 150, // piso (menor = mais rápido)
  specialCooldown: 500, // piso
  lifeRegen: 16,
  speed: 360,
};

// Armas: a gata pode trocar de arma como upgrade. Cada uma altera o ataque.
// `heldIcon` é o que ela carrega na boca (vazio = nada, como a Garra).
type Weapon = {
  name: string;
  desc: string;
  rangeMult: number;
  damageMult: number;
  cooldownMult: number;
  color: number;
  heldIcon: string;
};
const WEAPONS: Weapon[] = [
  { name: "Garra", desc: "Equilibrada", rangeMult: 1, damageMult: 1, cooldownMult: 1, color: 0xffffff, heldIcon: "" },
  { name: "Chicote", desc: "Longo alcance, menos dano", rangeMult: 1.6, damageMult: 0.7, cooldownMult: 1, color: 0x8de06a, heldIcon: "➰" },
  { name: "Marreta", desc: "Forte e lenta", rangeMult: 0.9, damageMult: 1.9, cooldownMult: 1.5, color: 0xff7ca8, heldIcon: "🔨" },
  { name: "Rajada", desc: "Rápida e fraca", rangeMult: 1.1, damageMult: 0.55, cooldownMult: 0.5, color: 0xffd479, heldIcon: "✨" },
];

// Tipos de monstro (variam sprite e stats). Multiplicam os valores da onda atual.
type MonsterType = { key: string; hpMult: number; speedMult: number; damageMult: number; scale: number };
const MONSTERS = {
  basic: { key: "monster", hpMult: 1, speedMult: 1, damageMult: 1, scale: 1 },
  fast: { key: "monster-fast", hpMult: 0.55, speedMult: 1.7, damageMult: 0.8, scale: 0.85 },
  tank: { key: "monster-tank", hpMult: 2.4, speedMult: 0.6, damageMult: 1.6, scale: 1.25 },
} satisfies Record<string, MonsterType>;

// Uma opção de melhoria mostrada ao subir de nível.
type Upgrade = { icon: string; title: string; desc: string; apply: () => void };

const BROTHER_DURATION = 6000;
const BROTHER_SPEED = 210;
const BROTHER_RANGE = 60;
const BROTHER_HIT_EVERY = 350;

const HUD_DEPTH = 100;
const OVERLAY_DEPTH = 1000;

const WIN_LEVEL = 50; // chegar aqui = vitória (aí encara o chefe)
const SPAWN_DELAY_AFTER_UPGRADE = 5000; // 5s de respiro depois de escolher o bônus
const WAVE_COUNTDOWN = 3000; // contagem regressiva (3, 2, 1...) entre as ondas

export class MainScene extends Phaser.Scene {
  private cat!: Phaser.Physics.Arcade.Sprite;
  private heldItem!: Phaser.GameObjects.Text; // arma na "boca" da gata
  private walkT = 0; // fase da animação de andar
  private floor!: Phaser.GameObjects.TileSprite; // fundo (muda a cada 10 níveis)
  private floorTier = 0;
  private monsters!: Phaser.Physics.Arcade.Group;
  private brother: Phaser.Physics.Arcade.Sprite | null = null;
  private boss: Phaser.Physics.Arcade.Sprite | null = null;
  private bossFight = false;
  private bossMaxHp = 0;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<"up" | "down" | "left" | "right", Phaser.Input.Keyboard.Key>;
  private attackKey!: Phaser.Input.Keyboard.Key;
  private specialKey!: Phaser.Input.Keyboard.Key;

  private stats = baseStats();
  private hp = 100;
  private points = 0;
  private xp = 0;
  private xpNeeded = 25;
  private level = 1;
  private pendingLevelUps = 0;
  private weaponIndex = 0;

  // Ondas (spawn gradual).
  private wave = 0;
  private waveTotal = 0; // quantos derrotar nesta onda
  private waveSpawned = 0; // quantos já nasceram
  private waveDefeated = 0; // quantos já morreram
  private monsterHp = 20;
  private monsterSpeed = 84;
  private monsterDamage = 5;
  private waveTransition = false;
  private spawnHoldUntil = 0; // não nasce monstro antes deste instante
  private nextWaveAt = 0; // quando a próxima onda começa (contagem regressiva)
  private waveCountdownText!: Phaser.GameObjects.Text;

  private invulnUntil = 0;
  private nextAttackAt = 0;
  private nextSpecialAt = 0;
  private brotherUntil = 0;
  private nextBrotherHitAt = 0;
  private runStartAt = 0;

  private paused = false;
  private isPaused = false; // pausa manual (ESC)
  private pauseUi: Phaser.GameObjects.GameObject[] = [];
  private isGameOver = false;
  private isVictory = false;

  private hpBar!: Phaser.GameObjects.Graphics;
  private bossHpBar!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private specialText!: Phaser.GameObjects.Text;
  private specialBar!: Phaser.GameObjects.Graphics;
  private upgradeUi: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super("MainScene");
  }

  preload() {
    this.load.svg("cat", "/sprites/cat.svg", { width: 56, height: 56 });
    this.load.svg("cat-blink", "/sprites/cat-blink.svg", { width: 56, height: 56 });
    this.load.svg("cat-brother", "/sprites/cat-brother.svg", { width: 52, height: 52 });
    this.load.svg("monster", "/sprites/monster.svg", { width: 48, height: 48 });
    this.load.svg("monster-fast", "/sprites/monster-fast.svg", { width: 44, height: 44 });
    this.load.svg("monster-tank", "/sprites/monster-tank.svg", { width: 56, height: 56 });
    this.load.svg("boss-cat", "/sprites/boss-cat.svg", { width: 64, height: 64 });
    // Fundos por tier (muda a cada 10 níveis). floor0 é a base.
    this.load.svg("floor0", "/sprites/floor.svg", { width: 64, height: 64 });
    for (let i = 1; i <= 5; i++) {
      this.load.svg(`floor${i}`, `/sprites/floor-${i}.svg`, { width: 64, height: 64 });
    }
    // Sons (8-bit gerados em scripts/gen-audio.mjs).
    for (const s of ["attack", "special", "hurt", "levelup", "victory", "gameover", "boss"]) {
      this.load.audio(`sfx-${s}`, `/audio/${s}.wav`);
    }
    this.load.audio("bgm", "/audio/bgm.wav");
  }

  create() {
    // Reset do estado (scene.restart reaproveita a instância).
    this.stats = baseStats();
    this.hp = this.stats.maxHp;
    this.points = 0;
    this.xp = 0;
    this.xpNeeded = 25;
    this.level = 1;
    this.pendingLevelUps = 0;
    this.weaponIndex = 0;
    this.wave = 0;
    this.waveTransition = false;
    this.spawnHoldUntil = 0;
    this.nextWaveAt = 0;
    this.invulnUntil = 0;
    this.nextAttackAt = 0;
    this.nextSpecialAt = 0;
    this.brother = null;
    this.brotherUntil = 0;
    this.boss = null;
    this.bossFight = false;
    this.bossMaxHp = 0;
    this.paused = false;
    this.isPaused = false;
    this.pauseUi = [];
    this.isGameOver = false;
    this.isVictory = false;
    this.upgradeUi = [];
    this.runStartAt = this.time.now;
    this.walkT = 0;
    this.floorTier = 0;

    // Fundo: tile repetido, bem atrás de tudo (o cenário muda a cada 10 níveis).
    this.floor = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "floor0").setOrigin(0, 0).setDepth(-10);

    this.cat = this.physics.add.sprite(400, 300, "cat");
    this.cat.setCollideWorldBounds(true);
    this.cat.body!.setSize(44, 44);
    this.cat.setDepth(10);

    // Arma que a gata carrega na boca (texto/emoji que segue ela).
    this.heldItem = this.add.text(0, 0, "", { fontSize: "18px" }).setOrigin(0.5).setDepth(11);

    // Piscadinha automática a cada ~3.2s.
    this.time.addEvent({ delay: 3200, loop: true, callback: () => this.blink() });

    this.monsters = this.physics.add.group();
    this.physics.add.overlap(this.cat, this.monsters, (_c, m) =>
      this.onHitByMonster(m as Phaser.Physics.Arcade.Sprite),
    );

    // HUD (depth alto pra ficar sempre acima dos monstros).
    this.add
      .text(16, 16, "SETAS/WASD  •  ESPAÇO: atacar  •  E: especial  •  ESC: pausa  •  M: som", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#cfd0ff",
      })
      .setDepth(HUD_DEPTH);
    this.add.text(16, 44, "Vida", { fontFamily: "monospace", fontSize: "14px", color: "#cfd0ff" }).setDepth(HUD_DEPTH);
    this.hpBar = this.add.graphics().setDepth(HUD_DEPTH);
    this.scoreText = this.hudText(this.scale.width - 16, 16, "#ffd479").setDepth(HUD_DEPTH);
    this.levelText = this.hudText(this.scale.width - 16, 40, "#a984ff").setDepth(HUD_DEPTH);
    this.waveText = this.hudText(this.scale.width - 16, 64, "#8de06a").setDepth(HUD_DEPTH);
    this.weaponText = this.add
      .text(16, this.scale.height - 56, "", { fontFamily: "monospace", fontSize: "14px", color: "#a984ff" })
      .setDepth(HUD_DEPTH);
    this.specialText = this.add
      .text(16, this.scale.height - 34, "", { fontFamily: "monospace", fontSize: "15px", color: "#ffd479" })
      .setDepth(HUD_DEPTH);
    this.specialBar = this.add.graphics().setDepth(HUD_DEPTH);
    this.bossHpBar = this.add.graphics().setDepth(HUD_DEPTH); // barra de vida do chefe (só no fim)
    this.waveCountdownText = this.add
      .text(this.scale.width / 2, 210, "", {
        fontFamily: "monospace",
        fontSize: "30px",
        color: "#ffffff",
        stroke: "#1a1a2e",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(OVERLAY_DEPTH)
      .setVisible(false);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    }) as Record<"up" | "down" | "left" | "right", Phaser.Input.Keyboard.Key>;
    this.attackKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.specialKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    // M liga/desliga todo o som.
    this.input.keyboard!.on("keydown-M", () => (this.sound.mute = !this.sound.mute));
    // ESC pausa/despausa.
    this.input.keyboard!.on("keydown-ESC", () => this.togglePause());

    // Música de fundo (uma só instância, mesmo com scene.restart).
    let bgm = this.sound.get("bgm");
    if (!bgm) bgm = this.sound.add("bgm", { loop: true, volume: 0.5 });
    if (!bgm.isPlaying) bgm.play();

    this.startWave(1);
    this.updateHud();
  }

  update(_time: number, delta: number) {
    // Fim da partida: gameplay congelado. O reinício vem do painel React.
    if (this.isGameOver || this.isVictory) return;
    if (this.paused || this.isPaused) return;

    this.handleMovement();
    this.updateCatCosmetics(delta);
    this.handleRegen(delta);
    this.chaseMonsters();
    this.handleAttack();
    this.handleSpecial();
    this.updateBrother();
    this.manageSpawns();
    this.checkWaveComplete();
    this.updateWaveCountdown();

    if (this.time.now < this.invulnUntil) {
      this.cat.setAlpha(Math.floor(this.time.now / 100) % 2 === 0 ? 0.35 : 1);
    } else {
      this.cat.setAlpha(1);
    }

    this.drawHpBar();
    this.drawSpecialBar();
    this.drawBossBar();
    this.updateHud();
  }

  // ---------------------------------------------------------------- movimento
  private handleMovement() {
    const left = this.cursors.left.isDown || this.wasd.left.isDown;
    const right = this.cursors.right.isDown || this.wasd.right.isDown;
    const up = this.cursors.up.isDown || this.wasd.up.isDown;
    const down = this.cursors.down.isDown || this.wasd.down.isDown;

    let vx = 0;
    let vy = 0;
    if (left) vx -= this.stats.speed;
    if (right) vx += this.stats.speed;
    if (up) vy -= this.stats.speed;
    if (down) vy += this.stats.speed;

    this.cat.setVelocity(vx, vy);
    if (vx < 0) this.cat.setFlipX(true);
    else if (vx > 0) this.cat.setFlipX(false);
  }

  // Piscadinha: troca pra textura de olhos fechados por um instante.
  private blink() {
    if (!this.cat || !this.cat.active || this.isGameOver || this.isVictory) return;
    this.cat.setTexture("cat-blink");
    this.time.delayedCall(130, () => this.cat.active && this.cat.setTexture("cat"));
  }

  // Andar "de gatinho" (balancinho) + a arma na boca acompanhando.
  private updateCatCosmetics(delta: number) {
    const body = this.cat.body as Phaser.Physics.Arcade.Body;
    const moving = body.velocity.lengthSq() > 1;

    if (moving) {
      this.walkT += delta / 1000;
      this.cat.setAngle(Math.sin(this.walkT * 12) * 6); // gingado lateral
      this.cat.setScale(1, 1 + Math.sin(this.walkT * 24) * 0.06); // saltinho (squash)
    } else {
      this.walkT = 0;
      this.cat.setAngle(0);
      this.cat.setScale(1, 1);
    }

    // Arma na boca: segue a gata, do lado pra onde ela olha.
    const w = this.weapon();
    if (w.heldIcon) {
      const dir = this.cat.flipX ? -1 : 1;
      this.heldItem
        .setVisible(true)
        .setText(w.heldIcon)
        .setPosition(this.cat.x + dir * 16, this.cat.y + 8)
        .setAngle(this.cat.angle);
    } else {
      this.heldItem.setVisible(false);
    }
  }

  private handleRegen(delta: number) {
    if (this.stats.lifeRegen > 0 && this.hp < this.stats.maxHp) {
      this.hp = Math.min(this.stats.maxHp, this.hp + (this.stats.lifeRegen * delta) / 1000);
    }
  }

  // ---------------------------------------------------------------- inimigos
  private chaseMonsters() {
    for (const m of this.activeMonsters()) {
      this.physics.moveToObject(m, this.cat, m.getData("speed") as number);
      m.setFlipX(this.cat.x < m.x);
    }
  }

  private onHitByMonster(monster: Phaser.Physics.Arcade.Sprite) {
    if (this.time.now < this.invulnUntil || this.hp <= 0) return;

    const dmg = (monster.getData("damage") as number) ?? this.monsterDamage;
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnUntil = this.time.now + 800;
    this.cameras.main.shake(120, 0.008);
    this.sound.play("sfx-hurt", { volume: 0.4 });

    if (this.hp <= 0) this.finishRun(false);
  }

  // Spawn GRADUAL: mantém no máximo `maxConcurrent` monstros vivos, nascendo aos
  // poucos até completar o total da onda. Assim não aparecem todos de uma vez.
  private manageSpawns() {
    if (this.bossFight) return; // na luta do chefe não nascem monstros comuns
    if (this.time.now < this.spawnHoldUntil) return;
    if (this.waveSpawned >= this.waveTotal) return;

    const base = this.wave < 5 ? 1 : 2; // ondas <5 começam com 1; >=5 começam com 2
    const maxConcurrent = Math.min(6, base + Math.floor(this.waveDefeated / 3)); // sobe conforme morrem

    while (this.activeMonsters().length < maxConcurrent && this.waveSpawned < this.waveTotal) {
      this.spawnOneMonster();
    }
  }

  private checkWaveComplete() {
    if (this.bossFight) return; // durante o chefe não avança ondas
    if (this.waveTransition) return;
    if (this.waveDefeated >= this.waveTotal) {
      this.waveTransition = true;
      // A próxima onda começa após a contagem — respeitando também o respiro
      // de 5s pós-upgrade (aí a contagem mostra 5, 4, 3, 2, 1).
      this.nextWaveAt = Math.max(this.time.now + WAVE_COUNTDOWN, this.spawnHoldUntil);
    }
  }

  // Mostra a contagem regressiva e, ao chegar a zero, inicia a próxima onda.
  private updateWaveCountdown() {
    if (!this.waveTransition || this.bossFight) {
      this.waveCountdownText.setVisible(false);
      return;
    }
    const remaining = this.nextWaveAt - this.time.now;
    if (remaining <= 0) {
      this.waveCountdownText.setVisible(false);
      this.startWave(this.wave + 1);
      this.waveTransition = false;
      return;
    }
    const secs = Math.ceil(remaining / 1000);
    this.waveCountdownText.setVisible(true).setText(`Próxima onda em ${secs}`);
  }

  private startWave(n: number) {
    this.wave = n;
    this.waveTotal = 4 + n; // onda 1 = 5 monstros no total
    this.waveSpawned = 0;
    this.waveDefeated = 0;
    this.monsterHp = 20 + (n - 1) * 15;
    this.monsterSpeed = Math.min(150, 78 + n * 6);
    // Dano escalonado: 5 até a onda 5, 10 até a 30, 15 daí em diante.
    this.monsterDamage = n < 6 ? 5 : n < 30 ? 10 : 15;
  }

  private spawnOneMonster() {
    this.waveSpawned++;
    const { x, y } = this.randomSpawnFarFromCat();
    const t = this.pickMonsterType();
    const m = this.physics.add.sprite(x, y, t.key);
    m.setScale(t.scale);
    m.setCollideWorldBounds(true);
    m.setData("hp", Math.round(this.monsterHp * t.hpMult));
    m.setData("speed", this.monsterSpeed * t.speedMult);
    m.setData("damage", Math.round(this.monsterDamage * t.damageMult));
    this.monsters.add(m);
  }

  // Sorteia o tipo do monstro conforme a onda: rápido a partir da 3, tanque da 5.
  private pickMonsterType(): MonsterType {
    const r = Math.random();
    if (this.wave >= 5 && r < 0.3) return MONSTERS.tank;
    if (this.wave >= 3 && r < 0.6) return MONSTERS.fast;
    return MONSTERS.basic;
  }

  private damageMonstersInRange(x: number, y: number, range: number, dmg: number) {
    for (const m of this.activeMonsters()) {
      // Considera o RAIO do corpo do monstro: acerta se o corpo dele encosta no
      // alcance (não só o centro). Assim o dano bate com o círculo que aparece.
      const reach = range + m.displayWidth / 2;
      if (Phaser.Math.Distance.Between(x, y, m.x, m.y) <= reach) {
        this.damageMonster(m, dmg);
      }
    }
  }

  private damageMonster(m: Phaser.Physics.Arcade.Sprite, dmg: number) {
    const hp = (m.getData("hp") as number) - dmg;
    if (hp <= 0) {
      const isBoss = m.getData("isBoss") === true;
      m.destroy();
      if (isBoss) {
        this.boss = null;
        this.finishRun(true); // derrotou o chefe = venceu!
        return;
      }
      this.points += 10;
      this.waveDefeated++;
      this.addXp(10);
    } else {
      m.setData("hp", hp);
      m.setTintFill(0xffffff);
      this.time.delayedCall(70, () => m.active && m.clearTint());
    }
  }

  // ---------------------------------------------------------------- ataque
  private weapon(): Weapon {
    return WEAPONS[this.weaponIndex];
  }

  private handleAttack() {
    const w = this.weapon();
    if (this.attackKey.isDown && this.time.now >= this.nextAttackAt) {
      this.nextAttackAt = this.time.now + this.stats.attackCooldown * w.cooldownMult;
      this.sound.play("sfx-attack", { volume: 0.35 });
      const range = this.stats.attackRange * w.rangeMult;

      const fx = this.add.circle(this.cat.x, this.cat.y, range, w.color, 0.18);
      fx.setScale(0.6);
      this.tweens.add({ targets: fx, scale: 1.0, alpha: 0, duration: 180, onComplete: () => fx.destroy() });

      this.damageMonstersInRange(this.cat.x, this.cat.y, range, this.stats.attackDamage * w.damageMult);
    }
  }

  // ---------------------------------------------------------------- especial
  private handleSpecial() {
    if (this.specialKey.isDown && !this.brother && this.time.now >= this.nextSpecialAt) {
      this.nextSpecialAt = this.time.now + this.stats.specialCooldown;
      this.brotherUntil = this.time.now + BROTHER_DURATION;
      this.nextBrotherHitAt = 0;
      this.brother = this.physics.add.sprite(this.cat.x - 30, this.cat.y, "cat-brother");
      this.brother.setCollideWorldBounds(true);
      this.brother.setDepth(10);
      this.sound.play("sfx-special", { volume: 0.5 });
    }
  }

  private updateBrother() {
    if (!this.brother) return;

    if (this.time.now >= this.brotherUntil) {
      this.brother.destroy();
      this.brother = null;
      return;
    }

    const target = this.nearestMonster(this.brother.x, this.brother.y);
    if (target) {
      this.physics.moveToObject(this.brother, target, BROTHER_SPEED);
      this.brother.setFlipX(target.x < this.brother.x);
    } else {
      this.physics.moveToObject(this.brother, this.cat, BROTHER_SPEED * 0.6);
    }

    if (this.time.now >= this.nextBrotherHitAt) {
      this.nextBrotherHitAt = this.time.now + BROTHER_HIT_EVERY;
      this.damageMonstersInRange(this.brother.x, this.brother.y, BROTHER_RANGE, this.stats.attackDamage);
    }
  }

  // ---------------------------------------------------------------- níveis
  private addXp(amount: number) {
    this.xp += amount;
    while (this.xp >= this.xpNeeded) {
      this.xp -= this.xpNeeded;
      this.level++;
      this.pendingLevelUps++;
      this.xpNeeded = 25 + (this.level - 1) * 20;
    }

    this.updateFloor(); // troca o cenário a cada 10 níveis

    // Chegou ao nível 50: em vez de vencer direto, encara o CHEFE.
    if (this.level >= WIN_LEVEL && !this.bossFight) {
      this.startBossFight();
      return;
    }
    this.tryOpenUpgrade();
  }

  // Nível 50: limpa os bichos e invoca o chefe (gato laranja de armadura).
  private startBossFight() {
    this.bossFight = true;
    this.pendingLevelUps = 0; // não abre mais upgrades
    for (const m of this.activeMonsters()) m.destroy();

    this.bossMaxHp = Math.round(this.stats.maxHp); // mesmo HP da Totoca agora
    const { x, y } = this.randomSpawnFarFromCat();
    const boss = this.physics.add.sprite(x, y, "boss-cat");
    boss.setScale(1.7);
    boss.setCollideWorldBounds(true);
    boss.setData("hp", this.bossMaxHp);
    boss.setData("speed", 70);
    boss.setData("damage", 15);
    boss.setData("isBoss", true);
    boss.setDepth(6);
    this.monsters.add(boss);
    this.boss = boss;

    // Som e aviso só do chefe.
    this.sound.play("sfx-boss", { volume: 0.7 });
    this.cameras.main.flash(400, 60, 20, 20);
    const txt = this.add
      .text(this.scale.width / 2, 130, "⚔️ CHEFE!", { fontFamily: "monospace", fontSize: "30px", color: "#ffcf33" })
      .setOrigin(0.5)
      .setDepth(OVERLAY_DEPTH);
    this.tweens.add({ targets: txt, alpha: 0, y: 100, duration: 2000, onComplete: () => txt.destroy() });
  }

  // Cenário muda a cada 10 níveis (tier 0 = 1–9, tier 1 = 10–19, ... tier 5 = 50).
  private updateFloor() {
    const tier = Math.min(5, Math.floor(this.level / 10));
    if (tier === this.floorTier) return;
    this.floorTier = tier;
    this.floor.setTexture(`floor${tier}`);

    // Feedback de que o cenário mudou.
    this.cameras.main.flash(300, 30, 30, 60);
    const txt = this.add
      .text(this.scale.width / 2, 120, "Novo cenário!", { fontFamily: "monospace", fontSize: "22px", color: "#ffffff" })
      .setOrigin(0.5)
      .setDepth(OVERLAY_DEPTH);
    this.tweens.add({ targets: txt, alpha: 0, y: 92, duration: 1500, onComplete: () => txt.destroy() });
  }

  private tryOpenUpgrade() {
    if (this.paused || this.isGameOver || this.isVictory || this.pendingLevelUps <= 0) return;
    this.showUpgradeChoice();
  }

  // Só oferece upgrades cujo status ainda não bateu no teto (item de balanceamento).
  private availableUpgrades(): Upgrade[] {
    const s = this.stats;
    const ups: Upgrade[] = [];
    if (s.attackDamage < CAP.attackDamage)
      ups.push({ icon: "⚔️", title: "Dano +", desc: "Ataque mais forte (+10)", apply: () => (s.attackDamage += 10) });
    if (s.attackRange < CAP.attackRange)
      ups.push({ icon: "🎯", title: "Alcance +", desc: "Golpe atinge mais longe", apply: () => (s.attackRange += 22) });
    if (s.maxHp < CAP.maxHp)
      ups.push({
        icon: "❤️",
        title: "Vida +",
        desc: "+25 de HP máximo (e cura)",
        apply: () => {
          s.maxHp += 25;
          this.hp = Math.min(s.maxHp, this.hp + 25);
        },
      });
    if (s.attackCooldown > CAP.attackCooldown)
      ups.push({
        icon: "⚡",
        title: "Ataque rápido",
        desc: "Menos tempo entre golpes",
        apply: () => (s.attackCooldown = Math.max(CAP.attackCooldown, s.attackCooldown - 60)),
      });
    if (s.specialCooldown > CAP.specialCooldown)
      ups.push({
        icon: "🐈",
        title: "Especial rápido",
        desc: "Recarrega o irmão mais rápido (até 0,5s)",
        apply: () => (s.specialCooldown = Math.max(CAP.specialCooldown, s.specialCooldown - 500)),
      });
    if (s.lifeRegen < CAP.lifeRegen)
      ups.push({ icon: "💚", title: "Regeneração", desc: "Recupera vida aos poucos", apply: () => (s.lifeRegen += 2.5) });
    if (s.speed < CAP.speed)
      ups.push({ icon: "🐾", title: "Patas ligeiras", desc: "A gata corre mais rápido", apply: () => (s.speed += 30) });
    return ups;
  }

  private buildOptions(): Upgrade[] {
    const pool = this.availableUpgrades();

    // Uma opção de TROCAR DE ARMA (para uma arma diferente da atual).
    const others = WEAPONS.filter((_, i) => i !== this.weaponIndex);
    if (others.length > 0) {
      const w = Phaser.Utils.Array.GetRandom(others);
      const idx = WEAPONS.indexOf(w);
      pool.push({ icon: "🗡️", title: `Arma: ${w.name}`, desc: w.desc, apply: () => (this.weaponIndex = idx) });
    }

    return Phaser.Utils.Array.Shuffle(pool).slice(0, 3);
  }

  private showUpgradeChoice() {
    this.paused = true;
    this.sound.play("sfx-levelup", { volume: 0.5 });
    this.cat.setVelocity(0, 0);
    for (const m of this.activeMonsters()) m.setVelocity(0, 0);
    if (this.brother) this.brother.setVelocity(0, 0);

    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    const dim = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0.6)
      .setOrigin(0, 0)
      .setDepth(OVERLAY_DEPTH);
    const heading = this.add
      .text(cx, cy - 130, `Nível ${this.level}! Escolha uma melhoria`, {
        fontFamily: "monospace",
        fontSize: "22px",
        color: "#ffffff",
      })
      .setOrigin(0.5)
      .setDepth(OVERLAY_DEPTH);
    this.upgradeUi.push(dim, heading);

    this.buildOptions().forEach((opt, i) => {
      const x = cx + (i - 1) * 210;
      const card = this.add
        .rectangle(x, cy, 190, 160, 0x2a2a44)
        .setStrokeStyle(2, 0x7c6cff)
        .setDepth(OVERLAY_DEPTH)
        .setInteractive({ useHandCursor: true });
      const icon = this.add
        .text(x, cy - 48, opt.icon, { fontFamily: "sans-serif", fontSize: "36px" })
        .setOrigin(0.5)
        .setDepth(OVERLAY_DEPTH);
      const title = this.add
        .text(x, cy - 6, opt.title, { fontFamily: "monospace", fontSize: "18px", color: "#a984ff" })
        .setOrigin(0.5)
        .setDepth(OVERLAY_DEPTH);
      const desc = this.add
        .text(x, cy + 34, opt.desc, {
          fontFamily: "monospace",
          fontSize: "13px",
          color: "#cfd0ff",
          align: "center",
          wordWrap: { width: 170 },
        })
        .setOrigin(0.5)
        .setDepth(OVERLAY_DEPTH);

      card.on("pointerover", () => card.setFillStyle(0x3a3a5f));
      card.on("pointerout", () => card.setFillStyle(0x2a2a44));
      card.on("pointerdown", () => this.chooseUpgrade(opt));

      this.upgradeUi.push(card, icon, title, desc);
    });
  }

  private chooseUpgrade(opt: Upgrade) {
    opt.apply();
    for (const obj of this.upgradeUi) obj.destroy();
    this.upgradeUi = [];
    this.pendingLevelUps--;
    this.paused = false;
    // 5s de respiro: os slimes da próxima leva só aparecem depois disso.
    this.spawnHoldUntil = this.time.now + SPAWN_DELAY_AFTER_UPGRADE;
    this.tryOpenUpgrade(); // se subiu vários níveis de uma vez
  }

  // ---------------------------------------------------------------- fim de jogo
  private finishRun(won: boolean) {
    if (this.isGameOver || this.isVictory) return;
    if (won) this.isVictory = true;
    else this.isGameOver = true;

    this.cat.setVelocity(0, 0);
    this.cat.setAngle(0).setScale(1, 1);
    this.heldItem.setVisible(false);
    this.bossHpBar.clear();
    this.waveCountdownText.setVisible(false);
    for (const m of this.activeMonsters()) m.setVelocity(0, 0);
    if (this.brother) {
      this.brother.destroy();
      this.brother = null;
    }

    const durationMs = won ? Math.round(this.time.now - this.runStartAt) : null;
    this.sound.play(won ? "sfx-victory" : "sfx-gameover", { volume: 0.6 });
    if (won) this.victoryFx();

    // A TELA de fim (pontos, tempo, salvar, jogar de novo) é do React — aqui só
    // congelamos o jogo e avisamos o resultado. Fluxo único de game over.
    const result: GameResult = { points: this.points, level: this.level, wave: this.wave, won, durationMs };
    const notify = this.game.registry.get("onGameOver") as ((r: GameResult) => void) | undefined;
    notify?.(result);
  }

  // Animação de vitória: a gata comemora e emojis sobem pela tela.
  private victoryFx() {
    // Girinho + pulinho da gata.
    this.tweens.add({ targets: this.cat, angle: 360, duration: 700, ease: "Cubic.easeOut" });
    this.tweens.add({ targets: this.cat, scaleX: 1.3, scaleY: 1.3, yoyo: true, repeat: 3, duration: 220 });

    const emojis = ["⭐", "💛", "🐾", "🎉", "🐈", "✨"];
    for (let i = 0; i < 28; i++) {
      const x = Phaser.Math.Between(30, this.scale.width - 30);
      const t = this.add
        .text(x, this.scale.height + 20, Phaser.Utils.Array.GetRandom(emojis), { fontSize: "28px" })
        .setDepth(OVERLAY_DEPTH)
        .setOrigin(0.5);
      this.tweens.add({
        targets: t,
        y: -40,
        angle: Phaser.Math.Between(-220, 220),
        duration: Phaser.Math.Between(1500, 3200),
        delay: i * 70,
        ease: "Sine.easeOut",
        onComplete: () => t.destroy(),
      });
    }
  }

  // ---------------------------------------------------------------- helpers
  private activeMonsters(): Phaser.Physics.Arcade.Sprite[] {
    return this.monsters.getChildren().filter((o) => o.active) as Phaser.Physics.Arcade.Sprite[];
  }

  private nearestMonster(x: number, y: number): Phaser.Physics.Arcade.Sprite | null {
    let best: Phaser.Physics.Arcade.Sprite | null = null;
    let bestDist = Infinity;
    for (const m of this.activeMonsters()) {
      const d = Phaser.Math.Distance.Between(x, y, m.x, m.y);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  private randomSpawnFarFromCat(): { x: number; y: number } {
    const margin = 40;
    let x = 0;
    let y = 0;
    do {
      x = Phaser.Math.Between(margin, this.scale.width - margin);
      y = Phaser.Math.Between(margin, this.scale.height - margin);
    } while (Phaser.Math.Distance.Between(x, y, this.cat.x, this.cat.y) < 200);
    return { x, y };
  }

  private hudText(x: number, y: number, color: string): Phaser.GameObjects.Text {
    return this.add.text(x, y, "", { fontFamily: "monospace", fontSize: "16px", color }).setOrigin(1, 0);
  }

  private updateHud() {
    this.scoreText.setText(`Pontos: ${this.points}`);
    this.levelText.setText(`Nível ${this.level}/${WIN_LEVEL}  (${Math.floor(this.xp)}/${this.xpNeeded} xp)`);
    this.waveText.setText(
      this.bossFight ? "⚔️ CHEFE" : `Onda ${this.wave}  •  faltam ${Math.max(0, this.waveTotal - this.waveDefeated)}`,
    );
    this.weaponText.setText(`Arma: ${this.weapon().name}`);

    if (this.brother) {
      this.specialText.setText("Especial: ATIVO!");
    } else {
      const remaining = Math.max(0, this.nextSpecialAt - this.time.now);
      this.specialText.setText(remaining > 0 ? `Especial [E]: ${(remaining / 1000).toFixed(1)}s` : "Especial [E]: pronto");
    }
  }

  private drawHpBar() {
    const x = 16;
    const y = 62;
    const w = 200;
    const h = 16;
    const pct = Phaser.Math.Clamp(this.hp / this.stats.maxHp, 0, 1);

    this.hpBar.clear();
    this.hpBar.fillStyle(0x000000, 0.4).fillRect(x - 2, y - 2, w + 4, h + 4);
    this.hpBar.fillStyle(0x333344, 1).fillRect(x, y, w, h);
    const color = pct > 0.5 ? 0x5ad46a : pct > 0.25 ? 0xf2c94c : 0xef5b5b;
    this.hpBar.fillStyle(color, 1).fillRect(x, y, w * pct, h);
  }

  private drawSpecialBar() {
    const x = 16;
    const y = this.scale.height - 14;
    const w = 150;
    const h = 8;

    let pct: number;
    let color: number;
    if (this.brother) {
      pct = 1;
      color = 0xffd23f;
    } else {
      const remaining = Math.max(0, this.nextSpecialAt - this.time.now);
      pct = Phaser.Math.Clamp(1 - remaining / this.stats.specialCooldown, 0, 1);
      color = pct >= 1 ? 0x5ad46a : 0x7c6cff;
    }

    this.specialBar.clear();
    this.specialBar.fillStyle(0x000000, 0.4).fillRect(x - 2, y - 2, w + 4, h + 4);
    this.specialBar.fillStyle(0x333344, 1).fillRect(x, y, w, h);
    this.specialBar.fillStyle(color, 1).fillRect(x, y, w * pct, h);
  }

  // Barra de vida do chefe (grande, no topo), só durante a luta.
  private drawBossBar() {
    this.bossHpBar.clear();
    if (!this.bossFight || !this.boss || !this.boss.active) return;

    const w = 360;
    const h = 18;
    const x = (this.scale.width - w) / 2;
    const y = 90;
    const pct = Phaser.Math.Clamp((this.boss.getData("hp") as number) / this.bossMaxHp, 0, 1);

    this.bossHpBar.fillStyle(0x000000, 0.5).fillRect(x - 3, y - 3, w + 6, h + 6);
    this.bossHpBar.fillStyle(0x3a1a1a, 1).fillRect(x, y, w, h);
    this.bossHpBar.fillStyle(0xef5b5b, 1).fillRect(x, y, w * pct, h);
  }

  // Pausa manual (ESC). Não pausa durante a escolha de upgrade nem no fim.
  private togglePause() {
    if (this.isGameOver || this.isVictory || this.paused) return;
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      this.cat.setVelocity(0, 0);
      for (const m of this.activeMonsters()) m.setVelocity(0, 0);
      if (this.brother) this.brother.setVelocity(0, 0);
      this.sound.pauseAll();

      const cx = this.scale.width / 2;
      const cy = this.scale.height / 2;
      const dim = this.add
        .rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0.55)
        .setOrigin(0, 0)
        .setDepth(OVERLAY_DEPTH);
      const t1 = this.add
        .text(cx, cy - 16, "PAUSA", { fontFamily: "monospace", fontSize: "40px", color: "#ffffff" })
        .setOrigin(0.5)
        .setDepth(OVERLAY_DEPTH);
      const t2 = this.add
        .text(cx, cy + 28, "ESC para continuar", { fontFamily: "monospace", fontSize: "16px", color: "#cfd0ff" })
        .setOrigin(0.5)
        .setDepth(OVERLAY_DEPTH);
      this.pauseUi.push(dim, t1, t2);
    } else {
      for (const obj of this.pauseUi) obj.destroy();
      this.pauseUi = [];
      this.sound.resumeAll();
    }
  }
}
