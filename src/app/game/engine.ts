import {
  ENEMY_ARCHETYPES,
  HERO_MAP,
  PET_MAP,
  WEAPON_MAP,
  getHeroWaveEnemies,
} from './data';
import { GameAudio } from './audio';
import {
  EnemyKind,
  HeroId,
  HudSnapshot,
  MapDef,
  PetId,
  PlayerControl,
  PlayerSlotConfig,
  RelicId,
  SaveData,
  WeaponId,
} from './models';
import { renderGameWorld } from './renderer';
import {
  FighterEnemy,
  FighterPlayer,
  FloatingText,
  GRAVITY,
  HedgehogMount,
  InteractiveSpot,
  LANE_MAX_Z,
  LANE_MIN_Z,
  LightningArc,
  Particle,
  Projectile,
  StageHazard,
  WorldPickup,
} from './sim-types';

const VIEW_W = 1280;
const VIEW_H = 720;

export interface TouchInputState {
  dx: number;
  dz: number;
  attack: boolean;
  heavy: boolean;
  magic: boolean;
  jump: boolean;
  block: boolean;
  interact: boolean;
}

export interface StageFinishEvent {
  mapId: number;
  victory: boolean;
  goldEarned: number;
  xpByHero: Partial<Record<HeroId, number>>;
  defeated: number;
  arenaWave: number;
  arenaScore: number;
  petsFound: PetId[];
  relicsFound: RelicId[];
  weaponsFound: WeaponId[];
}

export class GameEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private lastTs = 0;
  private nextId = 1;

  private map!: MapDef;
  private saveSnapshot!: SaveData;
  private audio!: GameAudio;
  private onHud: (hud: HudSnapshot) => void;
  private onFinish: (evt: StageFinishEvent) => void;

  private keys = new Set<string>();
  private justPressed = new Set<string>();
  private prevPadButtons = new Map<number, boolean[]>();
  private padJustPressed = new Map<number, Set<number>>();
  private connectedPadsCount = 0;
  private touch: TouchInputState = {
    dx: 0,
    dz: 0,
    attack: false,
    heavy: false,
    magic: false,
    jump: false,
    block: false,
    interact: false,
  };

  private time = 0;
  private camX = 0;
  private lockX: number | null = null;
  private hitstopTimer = 0;
  private shakeMag = 0;
  private paused = false;
  private ended = false;
  private status: 'playing' | 'paused' | 'victory' | 'defeat' = 'playing';

  private players: FighterPlayer[] = [];
  private enemies: FighterEnemy[] = [];
  private projectiles: Projectile[] = [];
  private pickups: WorldPickup[] = [];
  private mounts: HedgehogMount[] = [];
  private spots: InteractiveSpot[] = [];
  private hazards: StageHazard[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private arcs: LightningArc[] = [];

  private currentWave = 0;
  private waveTriggers: number[] = [];
  private waveActive = false;
  private waveClearDelay = 0;
  private hazardTimer = 2.5;
  private hudEmitTimer = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private interactHint: string | null = null;
  private hornCooldown = 0;

  private goldEarned = 0;
  private score = 0;
  private defeated = 0;
  private petsFound: PetId[] = [];
  private relicsFound: RelicId[] = [];
  private weaponsFound: WeaponId[] = [];
  private heldRelics = new Set<RelicId>();
  private newUnlocks: string[] = [];
  private levelUps: string[] = [];
  private carrotStock = 0;

  constructor(
    onHud: (hud: HudSnapshot) => void,
    onFinish: (evt: StageFinishEvent) => void,
  ) {
    this.onHud = onHud;
    this.onFinish = onFinish;
  }

  attach(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('gamepadconnected', this.handleGamepadChange);
    window.addEventListener('gamepaddisconnected', this.handleGamepadChange);
    this.connectedPadsCount = this.countConnectedGamepads();
  }

  detach(): void {
    this.stop();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('gamepadconnected', this.handleGamepadChange);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadChange);
    this.canvas = null;
    this.ctx = null;
  }

  private handleGamepadChange = (): void => {
    this.connectedPadsCount = this.countConnectedGamepads();
    if (this.map) {
      this.emitHud();
    }
  };

  private handleResize = (): void => {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = VIEW_W * dpr;
    this.canvas.height = VIEW_H * dpr;
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ].includes(code)
    ) {
      e.preventDefault();
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (!this.ended) this.togglePause();
      return;
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  setTouchInput(next: Partial<TouchInputState>): void {
    Object.assign(this.touch, next);
  }

  useHornManual(): void {
    if (this.paused || this.ended) return;
    const lead = this.players.find((p) => p.control === 'p1' && p.alive) || this.players.find((p) => p.alive);
    if (lead) this.triggerMagicHorn(lead);
  }

  eatStockCarrot(): void {
    if (this.paused || this.ended || this.carrotStock <= 0) return;
    const target =
      this.players.find((p) => (p.control === 'p1' || p.control === 'pad1') && p.alive) ??
      this.players.find((p) => p.alive);
    if (!target) return;
    this.carrotStock -= 1;
    const heal = Math.round(target.maxHp * 0.38);
    target.hp = Math.min(target.maxHp, target.hp + heal);
    this.audio.playCarrot();
    this.spawnText(target.x, target.z - 86, `+${heal} HP`, '#4ade80', 22);
    this.emitHud();
  }

  start(
    map: MapDef,
    slots: PlayerSlotConfig[],
    save: SaveData,
    audio: GameAudio,
  ): void {
    this.stop();
    this.map = map;
    this.saveSnapshot = save;
    this.audio = audio;

    this.time = 0;
    this.camX = 0;
    this.lockX = null;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.paused = false;
    this.ended = false;
    this.status = 'playing';

    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.mounts = [];
    this.spots = [];
    this.hazards = [];
    this.particles = [];
    this.texts = [];
    this.arcs = [];

    this.goldEarned = 0;
    this.score = 0;
    this.defeated = 0;
    this.petsFound = [];
    this.relicsFound = [];
    this.weaponsFound = [];
    this.newUnlocks = [];
    this.levelUps = [];
    this.heldRelics = new Set(save.unlockedRelics);
    this.carrotStock = 1;
    this.hornCooldown = 0;
    this.currentWave = 0;
    this.waveActive = false;
    this.waveClearDelay = 0;
    this.hazardTimer = 2.4;

    // Build active players from lobby slots
    this.players = [];
    const activeSlots = slots.filter((s) => s.control !== 'off');
    if (activeSlots.length === 0) {
      activeSlots.push({ slotIndex: 0, control: 'p1', heroId: 'red' });
    }
    activeSlots.forEach((slot, idx) => {
      const heroDef = HERO_MAP[slot.heroId];
      const hs = save.heroes[slot.heroId];
      const weapon = WEAPON_MAP[hs.equippedWeapon] || WEAPON_MAP[heroDef.defaultWeaponId];
      const pet = hs.equippedPet && save.unlockedPets.includes(hs.equippedPet)
        ? PET_MAP[hs.equippedPet]
        : null;

      const str = hs.stats.strength + (pet?.bonusStats?.strength ?? 0) + weapon.damageBonus;
      const mag = hs.stats.magic + (pet?.bonusStats?.magic ?? 0) + weapon.magicBonus;
      const def = hs.stats.defense + (pet?.bonusStats?.defense ?? 0);
      const spd = hs.stats.speed + weapon.speedBonus;
      const maxHp = 115 + def * 9 + hs.level * 6 + (pet?.maxHpBonus ?? 0);
      const maxMp = 80 + mag * 8;

      const px = 190 - (idx % 2) * 52;
      const pz = 420 + idx * 46;
      this.players.push({
        id: this.nextId++,
        slot: idx,
        control: slot.control as Exclude<PlayerControl, 'off'>,
        heroId: slot.heroId,
        x: px,
        z: Math.min(LANE_MAX_Z - 16, Math.max(LANE_MIN_Z + 16, pz)),
        y: 0,
        vx: 0,
        vz: 0,
        vy: 0,
        facing: 1,
        hp: maxHp,
        maxHp,
        mp: maxMp,
        maxMp,
        strength: str,
        magic: mag,
        defense: def,
        speed: spd,
        level: hs.level,
        weaponId: weapon.id,
        petId: pet?.id ?? null,
        alive: true,
        reviveProgress: 0,
        state: 'idle',
        stateTimer: 0,
        attackSeq: 0,
        attackHitIds: new Set(),
        invulnTimer: 0.6,
        comboCount: 0,
        comboTimer: 0,
        buffTimer: 0,
        ridingHedgehog: false,
        animTime: idx * 0.5,
        petX: px - 36,
        petZ: pz - 12,
        petY: 42,
        petTimer: 1.5 + idx * 0.4,
        xpMultiplier: pet?.xpMultiplier ?? 1,
        hasImmunity: pet?.id === 'turtle',
        poisonTick: 0,
        aiThinkTimer: 0,
        aiAttackCooldown: 0.4,
        magicCooldown: 0,
        dashCooldown: 0,
        xpEarned: 0,
        flashTimer: 0,
        hurtAngle: 0,
      });
    });

    // Stage wave triggers
    if (map.isArena) {
      this.waveTriggers = [0];
      this.startNextWave();
    } else {
      this.waveTriggers = [];
      for (let i = 0; i < map.waves; i++) {
        this.waveTriggers.push(280 + i * Math.floor((map.length - 820) / Math.max(1, map.waves - 1)));
      }
      this.showBanner(`${map.id}. ${map.name}`, 2.6);
    }

    // Spawn Hedgehog Mounts!
    if (map.hasHedgehogMount) {
      this.mounts.push({
        id: this.nextId++,
        x: map.isArena ? 580 : 540,
        z: 495,
        facing: 1,
        hp: 100,
        maxHp: 100,
        riddenBy: null,
        animTime: 0,
      });
    }

    // Spawn Pet Cage if map has a pet not yet owned
    if (map.petUnlock && !save.unlockedPets.includes(map.petUnlock)) {
      this.spots.push({
        id: this.nextId++,
        kind: 'pet_cage',
        x: Math.min(map.length - 520, 920),
        z: 392,
        used: false,
        label: `Zachraň: ${PET_MAP[map.petUnlock].name}`,
        petId: map.petUnlock,
        animTime: 0,
      });
    }

    // Spawn Relic pickup if map has an unowned relic (Shovel on 2, Horn on 7; Key drops from pirate boss on 6)
    if (map.relicUnlock === 'shovel' && !save.unlockedRelics.includes('shovel')) {
      this.pickups.push({
        id: this.nextId++,
        kind: 'relic',
        x: 690,
        z: 460,
        y: 0,
        vy: 0,
        vx: 0,
        value: 1,
        relicId: 'shovel',
        life: 999,
        bobPhase: 0,
      });
    } else if (map.relicUnlock === 'horn' && !save.unlockedRelics.includes('horn')) {
      this.pickups.push({
        id: this.nextId++,
        kind: 'relic',
        x: 1120,
        z: 455,
        y: 0,
        vy: 0,
        vx: 0,
        value: 1,
        relicId: 'horn',
        life: 999,
        bobPhase: 1.2,
      });
    }

    // Golden Chest in Černý hrad (Map 11)
    if (map.id === 11) {
      this.spots.push({
        id: this.nextId++,
        kind: 'chest',
        x: 1080,
        z: 400,
        used: false,
        label: 'Zlatá truhla',
        weaponId: 'lucifer_pitchfork',
        animTime: 0,
      });
    }

    // Dig spots (X marks) across campaign stages
    if (!map.isArena) {
      const digCount = map.id === 2 ? 3 : 2;
      for (let i = 0; i < digCount; i++) {
        this.spots.push({
          id: this.nextId++,
          kind: 'dig',
          x: 620 + i * 520,
          z: 450 + (i % 2) * 85,
          used: false,
          label: 'Vykopat (Lopata)',
          animTime: 0,
        });
      }
    }

    // Carrot patch on Mrkvová pole
    if (map.id === 2) {
      this.spots.push({
        id: this.nextId++,
        kind: 'carrot_patch',
        x: 840,
        z: 525,
        used: false,
        label: 'Natrhat mrkve',
        animTime: 0,
      });
    }

    // Giant Carrot buff spawns in early-mid fight so players always feel it!
    this.pickups.push({
      id: this.nextId++,
      kind: 'giant_carrot',
      x: map.isArena ? 640 : 1240,
      z: 495,
      y: 0,
      vy: 0,
      vx: 0,
      value: 1,
      life: 999,
      bobPhase: 0.5,
    });

    // Poison pools on Swamp (Map 4)
    if (map.hazards === 'poison') {
      [680, 1180, 1650].forEach((px, i) => {
        this.hazards.push({
          id: this.nextId++,
          kind: 'poison_pool',
          x: px,
          z: 440 + (i % 2) * 95,
          y: 0,
          radius: 74,
          timer: 999,
          maxTimer: 999,
          active: true,
          hitIds: new Set(),
        });
      });
    }

    // Steam vents on Factory (Map 8)
    if (map.hazards === 'steam') {
      [640, 1120, 1580, 1980].forEach((sx, i) => {
        this.hazards.push({
          id: this.nextId++,
          kind: 'steam_vent',
          x: sx,
          z: 465 + (i % 2) * 75,
          y: 0,
          radius: 56,
          timer: 2.2 + i * 0.7,
          maxTimer: 3.4,
          active: false,
          hitIds: new Set(),
        });
      });
    }

    this.audio.startMusic(map.id >= 9 || !!map.isArena);
    this.lastTs = performance.now();
    this.emitHud();
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.audio) this.audio.stopMusic();
  }

  togglePause(): void {
    if (this.ended) return;
    this.paused = !this.paused;
    this.status = this.paused ? 'paused' : 'playing';
    this.emitHud();
  }

  private loop = (ts: number): void => {
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.pollGamepads();

    if (!this.paused) {
      this.update(dt);
    }
    this.render();
    this.justPressed.clear();
    this.padJustPressed.clear();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private showBanner(text: string, dur = 2.0): void {
    this.bannerText = text;
    this.bannerTimer = dur;
  }

  private addShake(mag: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  private update(dt: number): void {
    this.time += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    if (this.hornCooldown > 0) this.hornCooldown = Math.max(0, this.hornCooldown - dt);
    this.shakeMag = Math.max(0, this.shakeMag - dt * 28);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Check wave progression triggers
    if (!this.waveActive && !this.ended) {
      if (this.map.isArena) {
        this.waveClearDelay -= dt;
        if (this.waveClearDelay <= 0) {
          this.startNextWave();
        }
      } else if (this.currentWave < this.map.waves) {
        const triggerX = this.waveTriggers[this.currentWave];
        const leadX = Math.max(...this.players.map((p) => p.x));
        if (leadX >= triggerX) {
          this.startNextWave();
        }
      }
    }

    this.interactHint = null;

    // Update players
    for (const p of this.players) {
      this.updatePlayer(p, dt);
    }

    // Co-op revive check
    for (const down of this.players) {
      if (down.alive) continue;
      let helper = false;
      for (const ally of this.players) {
        if (!ally.alive || ally.id === down.id) continue;
        if (Math.hypot(ally.x - down.x, ally.z - down.z) < 68) {
          helper = true;
          break;
        }
      }
      if (helper) {
        down.reviveProgress += dt * 0.72;
        if (down.reviveProgress >= 1) {
          down.alive = true;
          down.hp = Math.round(down.maxHp * 0.55);
          down.reviveProgress = 0;
          down.invulnTimer = 1.6;
          this.spawnText(down.x, down.z - 88, 'OŽIVEN!', '#4ade80', 22);
          this.audio.playCarrot();
        }
      } else {
        down.reviveProgress = Math.max(0, down.reviveProgress - dt * 0.2);
      }
    }

    // Update enemies
    for (const e of this.enemies) {
      this.updateEnemy(e, dt);
    }
    this.enemies = this.enemies.filter((e) => e.state !== 'dead' || e.deathTimer > 0);

    // Update wave completion
    if (this.waveActive && !this.ended) {
      const aliveEnemies = this.enemies.filter((e) => e.state !== 'dead').length;
      if (aliveEnemies === 0) {
        this.waveActive = false;
        this.lockX = null;
        if (this.map.isArena) {
          this.waveClearDelay = 2.0;
          this.goldEarned += 20 + this.currentWave * 5;
          this.showBanner(`Vlna ${this.currentWave} vyčištěna!`, 1.8);
          if (this.currentWave % 2 === 0) {
            this.pickups.push({
              id: this.nextId++,
              kind: 'carrot',
              x: VIEW_W * 0.5 + (Math.random() - 0.5) * 260,
              z: 480,
              y: 80,
              vy: 0,
              vx: 0,
              value: 45,
              life: 30,
              bobPhase: Math.random() * 5,
            });
          }
          if (this.currentWave % 3 === 0) {
            this.pickups.push({
              id: this.nextId++,
              kind: 'giant_carrot',
              x: VIEW_W * 0.5,
              z: 495,
              y: 90,
              vy: 0,
              vx: 0,
              value: 1,
              life: 30,
              bobPhase: 0,
            });
          }
        } else if (this.currentWave >= this.map.waves) {
          this.finishStage(true);
        } else {
          this.showBanner('VPŘED ➔', 2.0);
        }
      }
    }

    // Update projectiles, pickups, hazards, particles, texts
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateHazards(dt);
    this.updateParticles(dt);

    // Check defeat
    if (!this.ended && this.players.every((p) => !p.alive)) {
      this.finishStage(false);
    }

    // Smooth camera follow
    const alivePlayers = this.players.filter((p) => p.alive);
    const focusX = alivePlayers.length
      ? alivePlayers.reduce((sum, p) => sum + p.x, 0) / alivePlayers.length
      : this.camX + VIEW_W * 0.45;
    let targetCam = focusX - VIEW_W * 0.4;
    if (this.lockX !== null) {
      targetCam = this.lockX;
    }
    const maxCam = Math.max(0, this.map.length - VIEW_W);
    targetCam = Math.max(0, Math.min(maxCam, targetCam));
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6);

    // Emit HUD at ~15Hz
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.065;
      this.emitHud();
    }
  }

  private startNextWave(): void {
    this.currentWave += 1;
    this.waveActive = true;
    if (!this.map.isArena) {
      this.lockX = Math.max(0, Math.min(this.map.length - VIEW_W, this.camX));
    } else {
      this.lockX = 0;
    }
    const kinds = getHeroWaveEnemies(this.map.id, this.currentWave);
    const hasBoss = kinds.some((k) => ENEMY_ARCHETYPES[k].boss);
    if (hasBoss) {
      this.audio.playBossRoar();
      this.showBanner(`BOSS: ${this.map.bossName}!`, 2.6);
    } else {
      this.showBanner(`Vlna ${this.currentWave}${this.map.isArena ? '' : ` / ${this.map.waves}`}`, 1.6);
    }

    kinds.forEach((kind, idx) => {
      const fromLeft = !hasBoss && idx % 3 === 2 && this.currentWave > 1;
      const sx = fromLeft
        ? Math.max(20, this.camX - 50 - idx * 32)
        : Math.min(this.map.length - 40, this.camX + VIEW_W + 40 + idx * 54);
      const sz = LANE_MIN_Z + 45 + ((idx * 67) % (LANE_MAX_Z - LANE_MIN_Z - 75));
      this.spawnEnemy(kind, sx, sz);
    });
  }

  private spawnEnemy(kind: EnemyKind, x: number, z: number): FighterEnemy {
    const a = ENEMY_ARCHETYPES[kind];
    const scaleHp = this.map.isArena ? 1 + (this.currentWave - 1) * 0.14 : 1;
    const e: FighterEnemy = {
      id: this.nextId++,
      kind,
      name: a.name,
      x,
      z,
      y: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      facing: -1,
      hp: Math.round(a.maxHp * scaleHp),
      maxHp: Math.round(a.maxHp * scaleHp),
      damage: a.damage,
      speed: a.speed,
      radius: a.radius,
      height: a.height,
      score: a.score,
      gold: a.gold,
      xp: a.xp,
      color: a.color,
      accent: a.accent,
      boss: !!a.boss,
      armored: !!a.armored,
      ranged: !!a.ranged,
      weakToIce: !!a.weakToIce,
      rider: !!a.rider,
      state: 'walk',
      stateTimer: 0,
      attackCooldown: 0.7 + Math.random() * 0.8,
      frozenTimer: 0,
      burnTimer: 0,
      poisonTimer: 0,
      statusTick: 0,
      flashTimer: 0,
      animTime: Math.random() * 5,
      bossPhase: 1,
      bossSpecialTimer: 3.5,
      didHit: false,
      chargeDir: -1,
      deathTimer: 0.5,
    };
    this.enemies.push(e);
    return e;
  }

  private readPlayerInput(p: FighterPlayer): {
    dx: number;
    dz: number;
    attack: boolean;
    heavy: boolean;
    magic: boolean;
    jump: boolean;
    block: boolean;
    interact: boolean;
    horn: boolean;
  } {
    if (p.control === 'p1') {
      let dx = this.touch.dx;
      let dz = this.touch.dz;
      if (this.keys.has('KeyA')) dx -= 1;
      if (this.keys.has('KeyD')) dx += 1;
      if (this.keys.has('KeyW')) dz -= 1;
      if (this.keys.has('KeyS')) dz += 1;

      // Also support Arrow keys if P2 is not using keyboard
      const p2Keyboard = this.players.some((pl) => pl.control === 'p2');
      if (!p2Keyboard) {
        if (this.keys.has('ArrowLeft')) dx -= 1;
        if (this.keys.has('ArrowRight')) dx += 1;
        if (this.keys.has('ArrowUp')) dz -= 1;
        if (this.keys.has('ArrowDown')) dz += 1;
      }

      // Auto-link Gamepad 0 to P1 if no explicit 'pad1' slot is assigned
      const hasExplicitPad1 = this.players.some((pl) => pl.control === 'pad1');
      const pad = hasExplicitPad1 ? null : this.readGamepadInput(0);
      if (pad) {
        if (Math.abs(pad.dx) > Math.abs(dx)) dx = pad.dx;
        if (Math.abs(pad.dz) > Math.abs(dz)) dz = pad.dz;
      }

      const out = {
        dx: Math.max(-1, Math.min(1, dx)),
        dz: Math.max(-1, Math.min(1, dz)),
        attack: this.justPressed.has('KeyJ') || this.touch.attack || !!pad?.attack,
        heavy: this.justPressed.has('KeyK') || this.touch.heavy || !!pad?.heavy,
        magic: this.justPressed.has('KeyL') || this.touch.magic || !!pad?.magic,
        jump: this.justPressed.has('Space') || this.touch.jump || !!pad?.jump,
        block: this.keys.has('KeyU') || this.touch.block || !!pad?.block,
        interact: this.justPressed.has('KeyE') || this.touch.interact || !!pad?.interact,
        horn: this.justPressed.has('KeyR') || !!pad?.horn,
      };
      // One-shot touch buttons reset
      this.touch.attack = false;
      this.touch.heavy = false;
      this.touch.magic = false;
      this.touch.jump = false;
      this.touch.interact = false;
      return out;
    }

    if (p.control === 'p2') {
      let dx = 0;
      let dz = 0;
      if (this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('ArrowRight')) dx += 1;
      if (this.keys.has('ArrowUp')) dz -= 1;
      if (this.keys.has('ArrowDown')) dz += 1;

      const hasExplicitPad2 = this.players.some((pl) => pl.control === 'pad2');
      const pad = hasExplicitPad2 ? null : this.readGamepadInput(1);
      if (pad) {
        if (Math.abs(pad.dx) > Math.abs(dx)) dx = pad.dx;
        if (Math.abs(pad.dz) > Math.abs(dz)) dz = pad.dz;
      }
      return {
        dx: Math.max(-1, Math.min(1, dx)),
        dz: Math.max(-1, Math.min(1, dz)),
        attack: this.justPressed.has('KeyZ') || this.justPressed.has('Numpad1') || !!pad?.attack,
        heavy: this.justPressed.has('KeyX') || this.justPressed.has('Numpad2') || !!pad?.heavy,
        magic: this.justPressed.has('KeyC') || this.justPressed.has('Numpad3') || !!pad?.magic,
        jump: this.justPressed.has('ShiftRight') || this.justPressed.has('Numpad0') || !!pad?.jump,
        block: this.keys.has('KeyV') || !!pad?.block,
        interact: this.justPressed.has('Enter') || !!pad?.interact,
        horn: !!pad?.horn,
      };
    }

    if (
      p.control === 'pad1' ||
      p.control === 'pad2' ||
      p.control === 'pad3' ||
      p.control === 'pad4'
    ) {
      const idx =
        p.control === 'pad1' ? 0 : p.control === 'pad2' ? 1 : p.control === 'pad3' ? 2 : 3;
      const pad = this.readGamepadInput(idx);
      if (pad) return pad;
      return {
        dx: 0,
        dz: 0,
        attack: false,
        heavy: false,
        magic: false,
        jump: false,
        block: false,
        interact: false,
        horn: false,
      };
    }

    // Smart AI Co-op Bunny Ally!
    return this.computeAiInput(p);
  }

  private getGamepads(): (Gamepad | null)[] {
    try {
      const raw = navigator.getGamepads?.();
      return raw ? Array.from(raw) : [];
    } catch {
      return [];
    }
  }

  private countConnectedGamepads(): number {
    return this.getGamepads().filter((g) => !!g && g.connected).length;
  }

  private getGamepad(index: number): Gamepad | null {
    const connected = this.getGamepads().filter((g): g is Gamepad => !!g && g.connected);
    return connected[index] ?? null;
  }

  private pollGamepads(): void {
    const connected = this.getGamepads().filter((g): g is Gamepad => !!g && g.connected);
    if (connected.length !== this.connectedPadsCount) {
      this.connectedPadsCount = connected.length;
      if (this.map) this.emitHud();
    }

    for (let i = 0; i < Math.min(4, connected.length); i++) {
      const gp = connected[i];
      const prev = this.prevPadButtons.get(i) ?? [];
      const cur: boolean[] = [];
      const just = new Set<number>();

      for (let b = 0; b < gp.buttons.length; b++) {
        const pressed = !!gp.buttons[b]?.pressed || (gp.buttons[b]?.value ?? 0) > 0.5;
        cur.push(pressed);
        if (pressed && !prev[b]) {
          just.add(b);
        }
      }
      this.prevPadButtons.set(i, cur);
      this.padJustPressed.set(i, just);

      // Start (9) toggles Pause from any connected gamepad
      if (just.has(9) && !this.ended) {
        this.togglePause();
      }
      // Back / Select (8) eats a healing carrot when playing
      if (just.has(8) && !this.paused && !this.ended) {
        this.eatStockCarrot();
      }
    }
  }

  private readGamepadInput(index: number): {
    dx: number;
    dz: number;
    attack: boolean;
    heavy: boolean;
    magic: boolean;
    jump: boolean;
    block: boolean;
    interact: boolean;
    horn: boolean;
  } | null {
    const gp = this.getGamepad(index);
    if (!gp) return null;
    const just = this.padJustPressed.get(index);
    const deadzone = 0.24;

    let dx = 0;
    let dz = 0;
    const ax = gp.axes[0] ?? 0;
    const ay = gp.axes[1] ?? 0;
    if (Math.abs(ax) > deadzone) {
      dx = (Math.sign(ax) * (Math.abs(ax) - deadzone)) / (1 - deadzone);
    }
    if (Math.abs(ay) > deadzone) {
      dz = (Math.sign(ay) * (Math.abs(ay) - deadzone)) / (1 - deadzone);
    }

    // D-Pad support (standard mapping: 12 up, 13 down, 14 left, 15 right)
    if (gp.buttons[14]?.pressed) dx = -1;
    if (gp.buttons[15]?.pressed) dx = 1;
    if (gp.buttons[12]?.pressed) dz = -1;
    if (gp.buttons[13]?.pressed) dz = 1;

    return {
      dx: Math.max(-1, Math.min(1, dx)),
      dz: Math.max(-1, Math.min(1, dz)),
      attack: !!just?.has(0), // A / Cross
      jump: !!just?.has(1), // B / Circle
      heavy: !!just?.has(2), // X / Square
      magic: !!just?.has(3), // Y / Triangle
      block: !!gp.buttons[4]?.pressed || (gp.buttons[6]?.value ?? 0) > 0.35, // LB / LT
      interact: !!just?.has(5), // RB
      horn: !!just?.has(7), // RT
    };
  }

  private rumbleForControl(
    control: Exclude<PlayerControl, 'off'>,
    strong: number,
    weak: number,
    durationMs: number,
  ): void {
    let idx = -1;
    if (control === 'pad1') idx = 0;
    else if (control === 'pad2') idx = 1;
    else if (control === 'pad3') idx = 2;
    else if (control === 'pad4') idx = 3;
    else if (control === 'p1' && !this.players.some((pl) => pl.control === 'pad1')) idx = 0;
    else if (control === 'p2' && !this.players.some((pl) => pl.control === 'pad2')) idx = 1;
    if (idx < 0) return;
    const gp = this.getGamepad(idx);
    const act = gp?.vibrationActuator as
      | { playEffect?: (type: string, opts: { duration: number; strongMagnitude: number; weakMagnitude: number }) => Promise<unknown> }
      | undefined;
    if (!act?.playEffect) return;
    try {
      void act.playEffect('dual-rumble', {
        duration: durationMs,
        strongMagnitude: Math.min(1, strong),
        weakMagnitude: Math.min(1, weak),
      });
    } catch {
      // Ignore browsers without dual-rumble support
    }
  }

  private computeAiInput(p: FighterPlayer) {
    let dx = 0;
    let dz = 0;
    let attack = false;
    let heavy = false;
    let magic = false;
    let jump = false;

    const aliveEnemies = this.enemies.filter((e) => e.state !== 'dead');
    if (aliveEnemies.length > 0) {
      let nearest = aliveEnemies[0];
      let bestDist = Infinity;
      for (const e of aliveEnemies) {
        const d = Math.hypot(e.x - p.x, (e.z - p.z) * 1.4);
        if (d < bestDist) {
          bestDist = d;
          nearest = e;
        }
      }
      const diffX = nearest.x - p.x;
      const diffZ = nearest.z - p.z;
      const desiredX = nearest.x + (diffX > 0 ? -56 : 56);
      const tx = desiredX - p.x;
      if (Math.abs(tx) > 16) dx = Math.sign(tx);
      if (Math.abs(diffZ) > 18) dz = Math.sign(diffZ);

      if (Math.abs(diffX) < 92 && Math.abs(diffZ) < 42 && p.aiAttackCooldown <= 0) {
        p.aiAttackCooldown = 0.42 + Math.random() * 0.25;
        if (p.mp >= 28 && p.magicCooldown <= 0 && Math.random() < 0.26) {
          magic = true;
        } else if (Math.random() < 0.24) {
          heavy = true;
        } else {
          attack = true;
        }
      } else if (Math.abs(diffX) > 170 && Math.abs(diffX) < 320 && p.mp >= 35 && p.magicCooldown <= 0 && Math.random() < 0.015) {
        magic = true;
      }
      if (nearest.y > 40 && p.y === 0 && Math.random() < 0.04) jump = true;
    } else {
      // Follow P1 neatly
      const lead = this.players.find((pl) => pl.control === 'p1') || this.players[0];
      const offsetX = lead.x - 68 * p.slot;
      const offsetZ = LANE_MIN_Z + 80 + p.slot * 48;
      if (Math.abs(offsetX - p.x) > 36) dx = Math.sign(offsetX - p.x);
      if (Math.abs(offsetZ - p.z) > 22) dz = Math.sign(offsetZ - p.z);
    }

    return { dx, dz, attack, heavy, magic, jump, block: false, interact: false, horn: false };
  }

  private updatePlayer(p: FighterPlayer, dt: number): void {
    p.animTime += dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.flashTimer > 0) p.flashTimer -= dt;
    if (p.magicCooldown > 0) p.magicCooldown -= dt;
    if (p.aiAttackCooldown > 0) p.aiAttackCooldown -= dt;
    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) p.comboCount = 0;
    }
    if (p.buffTimer > 0) {
      p.buffTimer -= dt;
      if (p.buffTimer <= 0) {
        this.spawnBurst(p.x, p.z, 35, '#fb923c', 10, 'star');
      }
    }

    // Regenerate MP
    p.mp = Math.min(p.maxMp, p.mp + (8.5 + p.magic * 0.45) * dt);

    // Update Pet companion
    this.updatePet(p, dt);

    if (!p.alive) return;

    const inp = this.readPlayerInput(p);

    // Check nearby interactive spots for prompt & E key
    for (const s of this.spots) {
      if (s.used) continue;
      if (Math.hypot(p.x - s.x, p.z - s.z) < 76) {
        if (p.control === 'p1') {
          if (s.kind === 'pet_cage') this.interactHint = `[E] ${s.label}`;
          else if (s.kind === 'chest') this.interactHint = this.heldRelics.has('golden_key') ? '[E] Otevřít zlatou truhlu!' : 'Potřebuješ Zlatý klíč (Mapa 6)';
          else if (s.kind === 'dig') this.interactHint = this.heldRelics.has('shovel') ? '[E] Vykopat poklad (Lopata)' : 'Potřebuješ Lopatu (Mapa 2)';
          else if (s.kind === 'carrot_patch') this.interactHint = '[E] Natrhat čerstvé mrkve';
        }
        if (inp.interact) {
          this.handleInteract(p, s);
        }
      }
    }

    // Check horn trigger
    if (inp.horn) {
      this.triggerMagicHorn(p);
    }

    // State timers
    if (p.stateTimer > 0) {
      p.stateTimer -= dt;
      if (p.state === 'attack' || p.state === 'heavy') {
        this.checkPlayerMeleeHits(p);
      }
      if (p.stateTimer <= 0) {
        p.state = 'idle';
      }
    }

    // Mount/dismount hedgehog with K near unmounted hedgehog
    if (inp.heavy && !p.ridingHedgehog) {
      const m = this.mounts.find((hm) => hm.riddenBy === null && Math.hypot(hm.x - p.x, hm.z - p.z) < 74);
      if (m) {
        m.riddenBy = p.id;
        p.ridingHedgehog = true;
        this.audio.playJump();
        this.spawnText(p.x, p.z - 86, 'JEŽEK!', '#fde047', 22);
        return;
      }
    }

    // Input actions
    const canAct = p.state === 'idle' || p.state === 'walk' || p.state === 'block';
    if (canAct) {
      if (inp.block && p.y === 0) {
        p.state = 'block';
        p.vx *= 0.6;
        p.vz *= 0.6;
      } else {
        if (p.state === 'block') p.state = 'idle';

        if (inp.magic && p.mp >= 22 && p.magicCooldown <= 0) {
          this.castMagic(p);
        } else if (inp.heavy) {
          p.state = 'heavy';
          p.stateTimer = 0.34;
          p.attackHitIds.clear();
          p.vx = p.facing * (p.ridingHedgehog ? 340 : 120);
          this.audio.playSwing();
        } else if (inp.attack) {
          p.state = 'attack';
          p.stateTimer = 0.22;
          p.attackSeq = (p.attackSeq + 1) % 3;
          p.attackHitIds.clear();
          this.audio.playSwing();
        }
      }
    }

    if (inp.jump && p.y === 0 && p.state !== 'hurt') {
      p.vy = p.buffTimer > 0 ? 640 : 560;
      this.audio.playJump();
    }

    // Horizontal & depth movement
    const speedMult = (p.ridingHedgehog ? 1.38 : 1) * (p.buffTimer > 0 ? 1.12 : 1);
    const moveSpeed = (210 + p.speed * 13) * speedMult;
    const accel = this.map.slippery ? 3.2 : 18;
    const canMove = p.state === 'idle' || p.state === 'walk' || p.y > 0;
    if (canMove) {
      const targetVx = inp.dx * moveSpeed;
      const targetVz = inp.dz * (moveSpeed * 0.68);
      p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
      p.vz += (targetVz - p.vz) * Math.min(1, dt * accel);
      if (Math.abs(inp.dx) > 0.1) p.facing = inp.dx > 0 ? 1 : -1;
      if (p.state !== 'attack' && p.state !== 'heavy' && p.state !== 'magic') {
        p.state = Math.hypot(inp.dx, inp.dz) > 0.1 ? 'walk' : 'idle';
      }
    } else if (p.state !== 'heavy') {
      p.vx *= Math.pow(0.05, dt);
      p.vz *= Math.pow(0.05, dt);
    }

    // Conveyor belt push (Map 8)
    if (this.map.conveyor && p.z > LANE_MIN_Z + 68 && p.z < LANE_MIN_Z + 188 && p.y === 0) {
      p.x -= 64 * dt;
    }

    p.x += p.vx * dt;
    p.z += p.vz * dt;

    // Gravity
    if (p.y > 0 || p.vy > 0) {
      p.vy -= GRAVITY * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
      }
    }

    // Clamp to lane & camera lock
    const minX = this.lockX !== null ? this.lockX + 34 : 34;
    const maxX = this.lockX !== null ? this.lockX + VIEW_W - 34 : this.map.length - 34;
    p.x = Math.max(minX, Math.min(maxX, p.x));
    p.z = Math.max(LANE_MIN_Z + 18, Math.min(LANE_MAX_Z, p.z));

    // Hedgehog mount spiky charge damage
    if (p.ridingHedgehog && Math.abs(p.vx) > 220) {
      for (const e of this.enemies) {
        if (e.state === 'dead' || e.flashTimer > 0.08) continue;
        if (Math.hypot(e.x - p.x, e.z - p.z) < 52) {
          this.damageEnemy(e, 14 + p.strength, p, true, false);
        }
      }
    }

    // Keep mount synced
    const mounted = this.mounts.find((hm) => hm.riddenBy === p.id);
    if (mounted) {
      mounted.x = p.x;
      mounted.z = p.z;
      mounted.facing = p.facing;
      mounted.animTime = p.animTime;
    }
  }

  private updatePet(p: FighterPlayer, dt: number): void {
    if (!p.petId) return;
    const tx = p.x - p.facing * 42;
    const tz = p.z - 8;
    p.petX += (tx - p.petX) * Math.min(1, dt * 5.2);
    p.petZ += (tz - p.petZ) * Math.min(1, dt * 5.2);
    p.petTimer -= dt;

    if (p.petTimer <= 0 && p.alive) {
      const nearest = this.findNearestEnemy(p.x, p.z, 340);
      if (p.petId === 'owl') {
        p.petTimer = 11.5;
        this.spawnPickup('coin', p.petX, p.petZ, 12);
        this.spawnText(p.petX, p.petZ - 58, 'Hú! Zlaťák!', '#facc15', 14);
      } else if (p.petId === 'hedgehog' && nearest && Math.hypot(nearest.x - p.x, nearest.z - p.z) < 95) {
        p.petTimer = 1.6;
        this.damageEnemy(nearest, 8 + p.defense, p, false, false);
        this.spawnBurst(nearest.x, nearest.z, 32, '#d9b382', 5, 'spark');
      } else if (p.petId === 'penguin' && nearest) {
        p.petTimer = 5.5;
        nearest.frozenTimer = Math.max(nearest.frozenTimer, 2.2);
        this.audio.playMagic('ice');
        this.spawnText(nearest.x, nearest.z - 78, 'ZMRAŽEN!', '#7dd3fc', 16);
      } else if (p.petId === 'mini_dragon' && nearest) {
        p.petTimer = 2.8;
        const dir = nearest.x >= p.petX ? 1 : -1;
        this.projectiles.push({
          id: this.nextId++,
          owner: 'player',
          kind: 'dragon_fire',
          x: p.petX,
          z: p.petZ,
          y: 38,
          vx: dir * 420,
          vz: 0,
          vy: 0,
          damage: 14 + p.magic,
          radius: 13,
          life: 1.3,
          maxLife: 1.3,
          color: '#fb923c',
          element: 'fire',
          hitIds: new Set(),
          sourceSlot: p.slot,
        });
      } else {
        p.petTimer = 1.0;
      }
    }
  }

  private handleInteract(p: FighterPlayer, s: InteractiveSpot): void {
    if (s.kind === 'pet_cage' && s.petId && !s.used) {
      s.used = true;
      this.petsFound.push(s.petId);
      if (!p.petId) p.petId = s.petId;
      this.audio.playVictory();
      this.spawnBurst(s.x, s.z, 32, '#facc15', 16, 'star');
      this.spawnText(s.x, s.z - 84, `MAZLÍČEK: ${PET_MAP[s.petId].name}!`, '#fde047', 22);
      this.showBanner(`Zachránil jsi: ${PET_MAP[s.petId].name}!`, 2.4);
    } else if (s.kind === 'dig' && !s.used) {
      if (!this.heldRelics.has('shovel')) {
        this.spawnText(s.x, s.z - 54, 'Najdi Lopatu na Mapě 2!', '#fb923c', 16);
        return;
      }
      s.used = true;
      this.audio.playDig();
      this.spawnBurst(s.x, s.z, 10, '#a16207', 12, 'circle');
      const roll = Math.random();
      if (roll < 0.45) {
        this.spawnPickup('coin', s.x - 16, s.z, 20);
        this.spawnPickup('coin', s.x + 16, s.z, 20);
      } else if (roll < 0.82) {
        this.spawnPickup('carrot', s.x, s.z, 55);
      } else {
        this.spawnPickup('giant_carrot', s.x, s.z, 1);
      }
    } else if (s.kind === 'carrot_patch' && !s.used) {
      s.used = true;
      this.audio.playCarrot();
      this.spawnPickup('carrot', s.x - 18, s.z, 45);
      this.spawnPickup('carrot', s.x + 18, s.z, 45);
      this.spawnText(s.x, s.z - 64, 'Čerstvé mrkve!', '#fb923c', 18);
    } else if (s.kind === 'chest' && !s.used) {
      if (!this.heldRelics.has('golden_key')) {
        this.spawnText(s.x, s.z - 62, 'Zamčeno! Chybí Zlatý klíč!', '#facc15', 16);
        return;
      }
      s.used = true;
      this.audio.playVictory();
      this.spawnBurst(s.x, s.z, 36, '#facc15', 22, 'star');
      if (s.weaponId) {
        this.weaponsFound.push(s.weaponId);
        p.weaponId = s.weaponId;
        this.spawnText(s.x, s.z - 90, 'VIDLY LUCIFERA!', '#ef4444', 26);
        this.showBanner('Získal jsi legendární Vidly samotného Lucifera!', 3.2);
      }
    }
  }

  private triggerMagicHorn(p: FighterPlayer): void {
    if (!this.heldRelics.has('horn')) {
      this.spawnText(p.x, p.z - 70, 'Kouzelný roh najdeš na Ledové hoře!', '#7dd3fc', 16);
      return;
    }
    if (this.hornCooldown > 0) return;
    this.hornCooldown = 9;
    this.audio.playHorn();
    this.addShake(11);
    this.particles.push({
      x: p.x,
      z: p.z,
      y: 28,
      vx: 0,
      vz: 0,
      vy: 0,
      size: 160,
      color: '#38bdf8',
      alpha: 0.9,
      life: 0.55,
      maxLife: 0.55,
      kind: 'ring',
      rot: 0,
      vrot: 0,
    });
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < 340) {
        this.damageEnemy(e, 28 + p.magic * 2, p, true, true, 'ice');
        e.vx = (e.x >= p.x ? 1 : -1) * 320;
        e.vy = 280;
      }
    }
    this.spawnText(p.x, p.z - 92, 'KOUZELNÝ ROH!', '#7dd3fc', 24);
  }

  private checkPlayerMeleeHits(p: FighterPlayer): void {
    const weapon = WEAPON_MAP[p.weaponId];
    const reach = (p.state === 'heavy' ? 105 : 88) * (p.buffTimer > 0 ? 1.38 : 1);
    const dmgBase = (p.state === 'heavy' ? 18 : 10) + p.strength * (p.state === 'heavy' ? 2.4 : 1.55);
    const buffMult = p.buffTimer > 0 ? 2.1 : 1;
    const airMult = p.y > 18 ? 1.25 : 1;

    for (const e of this.enemies) {
      if (e.state === 'dead' || p.attackHitIds.has(e.id)) continue;
      const dx = (e.x - p.x) * p.facing;
      const dz = Math.abs(e.z - p.z);
      if (dx >= -24 && dx <= reach + e.radius * 0.6 && dz <= 48 + e.radius * 0.4) {
        p.attackHitIds.add(e.id);
        let elem: 'fire' | 'ice' | 'poison' | 'lightning' | 'rainbow' | undefined =
          p.petId === 'fire_fox' && Math.random() < 0.35 ? 'fire' : undefined;
        let mult = 1;
        let armorBreak = p.state === 'heavy';

        if (weapon.effectKind === 'burn' && Math.random() < (weapon.rarity === 'legendary' ? 0.45 : weapon.rarity === 'epic' ? 0.38 : 0.18)) {
          elem = 'fire';
        } else if (weapon.effectKind === 'freeze' && Math.random() < (weapon.rarity === 'epic' ? 0.35 : 0.2)) {
          elem = 'ice';
        } else if (weapon.effectKind === 'poison' && Math.random() < 0.22) {
          elem = 'poison';
        } else if (weapon.effectKind === 'crit' && Math.random() < (weapon.rarity === 'epic' ? 0.3 : 0.24)) {
          mult = 1.45;
          this.spawnText(e.x, e.z - e.height - 26, 'KRIT!', '#facc15', 18);
        } else if (weapon.effectKind === 'heal' && Math.random() < 0.22 && p.alive) {
          p.hp = Math.min(p.maxHp, p.hp + 5);
          this.spawnText(p.x, p.z - 84, '+5 HP', '#f472b6', 15);
        } else if (weapon.effectKind === 'armor_break' || weapon.rarity === 'legendary') {
          armorBreak = true;
        }

        this.damageEnemy(
          e,
          Math.round(dmgBase * buffMult * airMult * mult),
          p,
          armorBreak,
          false,
          elem,
        );
        // Lifesteal from Netopýrek Křídlo!
        if (p.petId === 'bat' && p.alive) {
          p.hp = Math.min(p.maxHp, p.hp + 4);
        }
        // Launch juggling & knockback hammer!
        const extraKnock = weapon.effectKind === 'knockback' || weapon.rarity === 'legendary';
        if (p.state === 'heavy' || p.y > 18 || extraKnock) {
          e.vy = Math.max(e.vy, e.boss ? 190 : extraKnock ? 430 : 390);
          e.vx = p.facing * (e.boss ? 120 : extraKnock ? 260 : 210);
        }
      }
    }
  }

  private castMagic(p: FighterPlayer): void {
    const hero = HERO_MAP[p.heroId];
    p.mp = Math.max(0, p.mp - 24);
    p.magicCooldown = 0.55;
    p.state = 'magic';
    p.stateTimer = 0.3;
    const power = 20 + p.magic * 3.4;
    this.audio.playMagic(hero.element);

    if (hero.element === 'fire') {
      // Fire breath wave (3 burning orbs)
      for (let i = 0; i < 3; i++) {
        this.projectiles.push({
          id: this.nextId++,
          owner: 'player',
          kind: 'fire',
          x: p.x + p.facing * (32 + i * 18),
          z: p.z + (i - 1) * 14,
          y: 34,
          vx: p.facing * (440 + i * 40),
          vz: 0,
          vy: 0,
          damage: power * 0.85,
          radius: 19,
          life: 0.72,
          maxLife: 0.72,
          color: '#f97316',
          element: 'fire',
          hitIds: new Set(),
          sourceSlot: p.slot,
        });
      }
    } else if (hero.element === 'ice') {
      // Frost wave freezing enemies into ice cubes!
      this.projectiles.push({
        id: this.nextId++,
        owner: 'player',
        kind: 'ice',
        x: p.x + p.facing * 42,
        z: p.z,
        y: 30,
        vx: p.facing * 480,
        vz: 0,
        vy: 0,
        damage: power * 0.9,
        radius: 34,
        life: 0.95,
        maxLife: 0.95,
        color: '#7dd3fc',
        element: 'ice',
        hitIds: new Set(),
        sourceSlot: p.slot,
      });
      this.spawnBurst(p.x + p.facing * 46, p.z, 34, '#bae6fd', 12, 'star');
    } else if (hero.element === 'poison') {
      // Poison cloud + raining carrots!
      const tx = p.x + p.facing * 170;
      this.projectiles.push({
        id: this.nextId++,
        owner: 'player',
        kind: 'poison_cloud',
        x: tx,
        z: p.z,
        y: 36,
        vx: p.facing * 35,
        vz: 0,
        vy: 0,
        damage: power * 0.65,
        radius: 68,
        life: 2.6,
        maxLife: 2.6,
        color: '#84cc16',
        element: 'poison',
        hitIds: new Set(),
        sourceSlot: p.slot,
      });
      for (let i = 0; i < 4; i++) {
        this.projectiles.push({
          id: this.nextId++,
          owner: 'player',
          kind: 'falling_carrot',
          x: tx + (i - 1.5) * 44,
          z: p.z + (Math.random() - 0.5) * 44,
          y: 260 + i * 55,
          vx: 0,
          vz: 0,
          vy: -480,
          damage: power * 0.55,
          radius: 22,
          life: 1.4,
          maxLife: 1.4,
          color: '#f97316',
          element: 'poison',
          hitIds: new Set(),
          sourceSlot: p.slot,
        });
      }
    } else if (hero.element === 'lightning') {
      // Chain lightning jumping across up to 4 enemies!
      const hits: FighterEnemy[] = [];
      let curX = p.x + p.facing * 24;
      let curY = p.z - 42;
      const pts: { x: number; y: number }[] = [{ x: curX, y: curY }];
      for (let hop = 0; hop < 4; hop++) {
        let best: FighterEnemy | null = null;
        let bestD = 310;
        for (const e of this.enemies) {
          if (e.state === 'dead' || hits.includes(e)) continue;
          const d = Math.hypot(e.x - curX, e.z - p.z);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        if (!best) break;
        hits.push(best);
        pts.push({ x: best.x, y: best.z - 40 });
        curX = best.x;
        curY = best.z - 40;
        this.damageEnemy(best, Math.round(power * (1 - hop * 0.1)), p, false, true, 'lightning');
      }
      if (pts.length === 1) {
        pts.push({ x: curX + p.facing * 220, y: curY - 12 });
      }
      this.arcs.push({ points: pts, life: 0.28, maxLife: 0.28, color: '#facc15' });
      this.addShake(5);
    } else {
      // Pink Bunny: Rainbow wave + flying plushies + team HEAL!
      this.projectiles.push({
        id: this.nextId++,
        owner: 'player',
        kind: 'rainbow_wave',
        x: p.x + p.facing * 38,
        z: p.z,
        y: 34,
        vx: p.facing * 420,
        vz: 0,
        vy: 0,
        damage: power * 0.9,
        radius: 44,
        life: 0.95,
        maxLife: 0.95,
        color: '#f472b6',
        element: 'rainbow',
        hitIds: new Set(),
        sourceSlot: p.slot,
      });
      this.projectiles.push({
        id: this.nextId++,
        owner: 'player',
        kind: 'plushie',
        x: p.x + p.facing * 24,
        z: p.z - 14,
        y: 44,
        vx: p.facing * 360,
        vz: 0,
        vy: 140,
        damage: power * 0.7,
        radius: 20,
        life: 1.0,
        maxLife: 1.0,
        color: '#f9a8d4',
        element: 'rainbow',
        hitIds: new Set(),
        sourceSlot: p.slot,
      });
      for (const ally of this.players) {
        if (!ally.alive) continue;
        const heal = Math.round(14 + p.magic * 1.6);
        ally.hp = Math.min(ally.maxHp, ally.hp + heal);
        this.spawnText(ally.x, ally.z - 86, `+${heal}`, '#f472b6', 18);
        this.spawnBurst(ally.x, ally.z, 36, '#f472b6', 6, 'heart');
      }
    }
  }

  private damageEnemy(
    e: FighterEnemy,
    rawDmg: number,
    attacker: FighterPlayer | null,
    heavy: boolean,
    isMagic: boolean,
    element?: 'fire' | 'ice' | 'poison' | 'lightning' | 'rainbow',
  ): void {
    if (e.state === 'dead') return;
    let dmg = Math.max(2, Math.round(rawDmg));

    // Armored skeleton blocks frontal light physical hits!
    if (e.armored && !isMagic && !heavy && e.frozenTimer <= 0 && attacker) {
      const fromFront = (attacker.x - e.x) * e.facing > -6;
      if (fromFront) {
        dmg = Math.max(2, Math.round(dmg * 0.28));
        this.audio.playBlock();
        this.spawnText(e.x, e.z - e.height - 16, 'BLOK!', '#cbd5e1', 15);
      }
    }

    // Ice bonus against fire/coal devils!
    if (element === 'ice' && e.weakToIce) {
      dmg = Math.round(dmg * 1.55);
      this.spawnText(e.x, e.z - e.height - 28, 'SLABINA!', '#7dd3fc', 16);
    }

    // Apply elemental statuses
    if (element === 'ice') e.frozenTimer = Math.max(e.frozenTimer, e.boss ? 1.5 : 2.9);
    if (element === 'fire') e.burnTimer = Math.max(e.burnTimer, 3.2);
    if (element === 'poison') e.poisonTimer = Math.max(e.poisonTimer, 4.2);

    e.hp -= dmg;
    e.flashTimer = 0.14;
    if (attacker) {
      attacker.comboCount += 1;
      attacker.comboTimer = 2.6;
      if (attacker.comboCount >= 5) dmg += 0;
    }

    this.audio.playHit(heavy || isMagic);
    this.spawnText(
      e.x + (Math.random() - 0.5) * 20,
      e.z - e.height - 8,
      `${dmg}`,
      element === 'ice'
        ? '#7dd3fc'
        : element === 'fire'
          ? '#fb923c'
          : element === 'poison'
            ? '#a3e635'
            : element === 'lightning'
              ? '#facc15'
              : heavy
                ? '#fde047'
                : '#ffffff',
      heavy ? 24 : 18,
    );
    this.spawnBurst(
      e.x,
      e.z,
      e.y + e.height * 0.55,
      heavy ? '#fde047' : '#ffffff',
      heavy ? 9 : 5,
      'star',
    );

    if (heavy || isMagic) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
      this.addShake(heavy ? 6.5 : 4);
      if (attacker) this.rumbleForControl(attacker.control, heavy ? 0.55 : 0.35, heavy ? 0.7 : 0.5, heavy ? 110 : 85);
    } else {
      this.addShake(2.2);
      if (attacker) this.rumbleForControl(attacker.control, 0.15, 0.3, 55);
    }

    if (e.hp <= 0) {
      this.killEnemy(e, attacker);
    } else if (!e.boss && e.frozenTimer <= 0) {
      e.state = 'hurt';
      e.stateTimer = 0.22;
      if (attacker) e.vx = (e.x >= attacker.x ? 1 : -1) * (heavy ? 185 : 95);
    }
  }

  private killEnemy(e: FighterEnemy, killer: FighterPlayer | null): void {
    e.state = 'dead';
    e.deathTimer = 0.5;
    e.hp = 0;
    this.defeated += 1;
    this.score += e.score;
    const goldGain = e.gold;
    this.spawnPickup('coin', e.x, e.z, goldGain);
    if (e.boss || Math.random() < 0.26) {
      this.spawnPickup('carrot', e.x + 18, e.z, 38);
    }
    if (e.boss) {
      this.audio.playVictory();
      this.addShake(13);
      this.spawnPickup('giant_carrot', e.x - 16, e.z, 1);
      // Kapitán Černá Kost drops Zlatý klíč!
      if (e.kind === 'boss_pirate' && !this.saveSnapshot.unlockedRelics.includes('golden_key') && !this.relicsFound.includes('golden_key')) {
        this.spawnPickup('relic', e.x + 28, e.z + 10, 1, 'golden_key');
        this.showBanner('Vypadl Zlatý klíč!', 2.6);
      }
    }
    // Grant XP to active heroes
    for (const p of this.players) {
      p.xpEarned += Math.round(e.xp * p.xpMultiplier);
    }
    if (killer) {
      this.spawnBurst(e.x, e.z, 30, '#f5f0e1', e.boss ? 18 : 8, 'bone');
    }
  }

  private updateEnemy(e: FighterEnemy, dt: number): void {
    e.animTime += dt;
    if (e.flashTimer > 0) e.flashTimer -= dt;
    if (e.attackCooldown > 0) e.attackCooldown -= dt;

    if (e.state === 'dead') {
      e.deathTimer -= dt;
      return;
    }

    // Status damage ticks
    if (e.burnTimer > 0 || e.poisonTimer > 0) {
      e.statusTick += dt;
      if (e.burnTimer > 0) e.burnTimer -= dt;
      if (e.poisonTimer > 0) e.poisonTimer -= dt;
      if (e.statusTick >= 0.55) {
        e.statusTick = 0;
        const dot = (e.burnTimer > 0 ? 7 : 0) + (e.poisonTimer > 0 ? 8 : 0);
        if (dot > 0) {
          e.hp -= dot;
          this.spawnText(e.x, e.z - e.height - 8, `${dot}`, e.poisonTimer > 0 ? '#a3e635' : '#fb923c', 15);
          if (e.hp <= 0) {
            this.killEnemy(e, null);
            return;
          }
        }
      }
    }

    // Gravity for juggled enemies
    if (e.y > 0 || e.vy > 0) {
      e.vy -= GRAVITY * dt;
      e.y += e.vy * dt;
      if (e.y <= 0) {
        e.y = 0;
        e.vy = 0;
      }
    }

    // Frozen inside ice cube!
    if (e.frozenTimer > 0) {
      e.frozenTimer -= dt;
      e.vx *= Math.pow(0.05, dt);
      e.x += e.vx * dt;
      return;
    }

    // Target nearest alive player
    const target = this.findNearestPlayer(e.x, e.z);
    if (!target) return;

    if (e.state === 'hurt') {
      e.stateTimer -= dt;
      e.x += e.vx * dt;
      e.vx *= Math.pow(0.08, dt);
      if (e.stateTimer <= 0 && e.y === 0) e.state = 'walk';
      return;
    }

    // Boss special attacks (phase 2 below 50% HP!)
    if (e.boss) {
      if (e.hp < e.maxHp * 0.5 && e.bossPhase === 1) {
        e.bossPhase = 2;
        this.audio.playBossRoar();
        this.showBanner(`${e.name} ZUŘÍ!`, 1.8);
        this.addShake(9);
      }
      e.bossSpecialTimer -= dt;
      if (e.bossSpecialTimer <= 0) {
        e.bossSpecialTimer = e.bossPhase === 2 ? 3.0 : 4.4;
        this.performBossSpecial(e, target);
      }
    }

    const dx = target.x - e.x;
    const dz = target.z - e.z;
    const dist = Math.hypot(dx, dz);

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.28;
        e.didHit = false;
        if (e.ranged) {
          this.fireEnemyProjectile(e, target);
        }
      }
      return;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (!e.ranged && !e.didHit && Math.abs(dx) < (e.boss ? 102 : 76) && Math.abs(dz) < 42) {
        e.didHit = true;
        this.damagePlayer(target, e.damage, e.x);
      }
      if (e.stateTimer <= 0) {
        e.state = 'walk';
        e.attackCooldown = e.boss ? 1.15 : 1.35 + Math.random() * 0.6;
      }
      return;
    }

    e.facing = dx >= 0 ? 1 : -1;
    const desiredDist = e.ranged ? 250 : e.boss ? 74 : 56;
    if (dist > desiredDist || Math.abs(dz) > 30) {
      const mx = Math.abs(dx) > desiredDist - 12 ? Math.sign(dx) : 0;
      const mz = Math.abs(dz) > 22 ? Math.sign(dz) : 0;
      e.vx = mx * e.speed;
      e.vz = mz * (e.speed * 0.66);
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.state = 'walk';
    } else if (e.attackCooldown <= 0) {
      e.state = 'windup';
      e.stateTimer = e.boss ? 0.42 : 0.48;
      e.vx = 0;
      e.vz = 0;
    }

    e.z = Math.max(LANE_MIN_Z + 18, Math.min(LANE_MAX_Z, e.z));
    if (this.lockX !== null) {
      e.x = Math.max(this.lockX + 24, Math.min(this.lockX + VIEW_W - 24, e.x));
    }
  }

  private fireEnemyProjectile(e: FighterEnemy, target: FighterPlayer): void {
    const dir = target.x >= e.x ? 1 : -1;
    const isArrow = e.kind === 'skeleton_archer';
    const isBomb = e.kind === 'boss_pirate';
    const isSnow = e.kind === 'boss_golem';
    this.projectiles.push({
      id: this.nextId++,
      owner: 'enemy',
      kind: isArrow ? 'arrow' : isBomb ? 'bomb' : isSnow ? 'snowball' : 'ember',
      x: e.x + dir * 24,
      z: e.z,
      y: 36,
      vx: dir * (isArrow ? 360 : 280),
      vz: 0,
      vy: isBomb ? 210 : 0,
      damage: e.damage,
      radius: isSnow ? 20 : 12,
      life: 2.2,
      maxLife: 2.2,
      color: isSnow ? '#e0f2fe' : isBomb ? '#1e293b' : '#f97316',
      hitIds: new Set(),
    });
  }

  private performBossSpecial(e: FighterEnemy, target: FighterPlayer): void {
    if (e.kind === 'boss_hell_king' || e.kind === 'boss_azazel') {
      // Summon lava geysers under players + minions!
      this.hazards.push({
        id: this.nextId++,
        kind: 'lava_geyser',
        x: target.x,
        z: target.z,
        y: 0,
        radius: 62,
        timer: 1.0,
        maxTimer: 1.0,
        active: false,
        hitIds: new Set(),
      });
      if (e.kind === 'boss_hell_king' && this.enemies.length < 5) {
        this.spawnEnemy('imp', e.x - 90, LANE_MIN_Z + 90);
        this.spawnEnemy('skeleton_foot', e.x + 90, LANE_MAX_Z - 60);
      }
    } else if (e.kind === 'boss_golem') {
      this.fireEnemyProjectile(e, target);
    } else if (e.kind === 'boss_hellhound' || e.kind === 'boss_steam') {
      this.projectiles.push({
        id: this.nextId++,
        owner: 'enemy',
        kind: 'lava_orb',
        x: e.x + e.facing * 26,
        z: e.z,
        y: 38,
        vx: e.facing * 320,
        vz: 0,
        vy: 0,
        damage: e.damage,
        radius: 18,
        life: 2.0,
        maxLife: 2.0,
        color: '#ef4444',
        hitIds: new Set(),
      });
    } else if (e.kind === 'boss_bone_knight' || e.kind === 'boss_farmer') {
      // Charge lunge!
      e.vx = e.facing * 340;
      e.x += e.facing * 75;
      this.spawnBurst(e.x, e.z, 18, '#e7e5e4', 8, 'smoke');
    }
  }

  private damagePlayer(p: FighterPlayer, rawDmg: number, sourceX: number): void {
    if (!p.alive || p.invulnTimer > 0) return;
    if (p.state === 'block') {
      this.audio.playBlock();
      this.spawnText(p.x, p.z - 84, 'BLOK!', '#fde047', 16);
      this.rumbleForControl(p.control, 0.2, 0.45, 70);
      p.invulnTimer = 0.25;
      return;
    }
    const defRed = Math.min(0.65, p.defense * 0.032 + (p.buffTimer > 0 ? 0.35 : 0));
    const dmg = Math.max(2, Math.round(rawDmg * (1 - defRed)));
    p.hp -= dmg;
    p.flashTimer = 0.16;
    p.invulnTimer = 0.65;
    p.vx = (p.x >= sourceX ? 1 : -1) * 180;
    this.audio.playHit(true);
    this.addShake(5.5);
    this.rumbleForControl(p.control, 0.65, 0.55, 140);
    this.spawnText(p.x, p.z - 86, `-${dmg}`, '#f87171', 20);

    if (p.hp <= 0) {
      p.hp = 0;
      p.alive = false;
      p.ridingHedgehog = false;
      const mount = this.mounts.find((m) => m.riddenBy === p.id);
      if (mount) mount.riddenBy = null;
      this.spawnText(p.x, p.z - 94, 'PADL!', '#ef4444', 24);
    }
  }

  private updateProjectiles(dt: number): void {
    for (const pr of this.projectiles) {
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.z += pr.vz * dt;
      if (pr.kind === 'bomb' || pr.kind === 'plushie') {
        pr.vy -= 560 * dt;
      }
      pr.y += pr.vy * dt;
      if (pr.y < 0) {
        pr.y = 0;
        if (pr.kind === 'falling_carrot') {
          pr.life = 0;
        }
      }

      if (pr.owner === 'player') {
        const attacker = this.players.find((pl) => pl.slot === pr.sourceSlot) ?? null;
        for (const e of this.enemies) {
          if (e.state === 'dead') continue;
          if (pr.kind !== 'poison_cloud' && pr.hitIds.has(e.id)) continue;
          const dist = Math.hypot(e.x - pr.x, e.z - pr.z);
          if (dist <= pr.radius + e.radius) {
            if (pr.kind === 'poison_cloud') {
              if (!pr.hitIds.has(e.id) || Math.floor(pr.life * 2.2) !== Math.floor((pr.life + dt) * 2.2)) {
                pr.hitIds.add(e.id);
                this.damageEnemy(e, pr.damage * 0.45, attacker, false, true, 'poison');
              }
            } else {
              pr.hitIds.add(e.id);
              this.damageEnemy(e, pr.damage, attacker, pr.kind === 'rainbow_wave', true, pr.element);
              if (pr.kind === 'fire' || pr.kind === 'dragon_fire') {
                pr.life = 0;
              }
            }
          }
        }
      } else {
        for (const p of this.players) {
          if (!p.alive) continue;
          if (Math.hypot(p.x - pr.x, p.z - pr.z) <= pr.radius + 22 && Math.abs(p.y - pr.y) < 52) {
            // Arrow shield reflection!
            if (p.state === 'block' && pr.kind === 'arrow') {
              pr.owner = 'player';
              pr.vx = -pr.vx * 1.25;
              pr.damage = Math.round(pr.damage * 1.8);
              this.audio.playBlock();
              this.spawnText(p.x, p.z - 84, 'ODRAZ!', '#facc15', 18);
            } else {
              this.damagePlayer(p, pr.damage, pr.x);
              pr.life = 0;
            }
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
  }

  private updatePickups(dt: number): void {
    for (const pk of this.pickups) {
      pk.life -= dt;
      if (pk.y > 0 || pk.vy !== 0) {
        pk.vy -= GRAVITY * dt;
        pk.y += pk.vy * dt;
        pk.x += pk.vx * dt;
        if (pk.y <= 0) {
          pk.y = 0;
          pk.vy = 0;
          pk.vx = 0;
        }
      }
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - pk.x, p.z - pk.z) < 46) {
          if (pk.kind === 'coin') {
            this.goldEarned += pk.value;
            this.audio.playCoin();
            this.spawnText(pk.x, pk.z - 36, `+${pk.value} zlato`, '#facc15', 15);
          } else if (pk.kind === 'carrot') {
            if (p.hp < p.maxHp) {
              p.hp = Math.min(p.maxHp, p.hp + pk.value);
              this.spawnText(p.x, p.z - 82, `+${pk.value} HP`, '#4ade80', 18);
            } else {
              this.carrotStock += 1;
              this.spawnText(p.x, p.z - 82, '+1 mrkev', '#fb923c', 16);
            }
            this.audio.playCarrot();
          } else if (pk.kind === 'giant_carrot') {
            p.buffTimer = 9.0;
            p.hp = Math.min(p.maxHp, p.hp + 30);
            this.audio.playGiantCarrot();
            this.addShake(8);
            this.spawnText(p.x, p.z - 102, 'OBŘÍ MRKEV!', '#facc15', 26);
            this.showBanner(`${HERO_MAP[p.heroId].name}: SVALOVEC!`, 2.0);
          } else if (pk.kind === 'relic' && pk.relicId) {
            this.relicsFound.push(pk.relicId);
            this.heldRelics.add(pk.relicId);
            this.audio.playVictory();
            const label =
              pk.relicId === 'shovel'
                ? 'LOPATA!'
                : pk.relicId === 'horn'
                  ? 'KOUZELNÝ ROH!'
                  : 'ZLATÝ KLÍČ!';
            this.spawnText(pk.x, pk.z - 80, label, '#facc15', 24);
            this.showBanner(`Nalezen tajný předmět: ${label}`, 2.8);
          }
          pk.life = 0;
          break;
        }
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.life > 0);
  }

  private updateHazards(dt: number): void {
    // Spawn periodic stage hazards during combat
    if (this.waveActive && this.map.hazards && this.map.hazards !== 'poison' && this.map.hazards !== 'steam') {
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        this.hazardTimer = 3.2 + Math.random() * 1.8;
        const target = this.players.find((p) => p.alive);
        if (target) {
          const hx = target.x + (Math.random() - 0.5) * 180;
          const hz = LANE_MIN_Z + 45 + Math.random() * (LANE_MAX_Z - LANE_MIN_Z - 70);
          const kind =
            this.map.hazards === 'logs'
              ? 'log'
              : this.map.hazards === 'cannons'
                ? 'cannon_target'
                : this.map.hazards === 'avalanche'
                  ? 'avalanche'
                  : this.map.hazards === 'meteors'
                    ? 'meteor'
                    : 'lava_geyser';
          this.hazards.push({
            id: this.nextId++,
            kind,
            x: hx,
            z: hz,
            y: 340,
            radius: 56,
            timer: 1.15,
            maxTimer: 1.15,
            active: false,
            hitIds: new Set(),
          });
        }
      }
    }

    for (const h of this.hazards) {
      if (h.kind === 'poison_pool') {
        for (const p of this.players) {
          if (!p.alive || p.y > 10 || p.hasImmunity) continue;
          if (Math.hypot(p.x - h.x, p.z - h.z) < h.radius * 0.72) {
            p.poisonTick += dt;
            if (p.poisonTick >= 0.7) {
              p.poisonTick = 0;
              this.damagePlayer(p, 7, h.x);
            }
          }
        }
        continue;
      }

      if (h.kind === 'steam_vent') {
        h.timer -= dt;
        if (h.timer <= 0) {
          h.active = !h.active;
          h.timer = h.active ? 1.2 : 2.8;
          h.hitIds.clear();
        }
        if (h.active) {
          for (const p of this.players) {
            if (!p.alive || h.hitIds.has(p.id)) continue;
            if (Math.hypot(p.x - h.x, p.z - h.z) < h.radius * 0.75) {
              h.hitIds.add(p.id);
              this.damagePlayer(p, 12, h.x);
            }
          }
        }
        continue;
      }

      // Falling/erupting timed hazards
      h.timer -= dt;
      if (h.kind === 'log' || h.kind === 'avalanche' || h.kind === 'meteor') {
        h.y = Math.max(0, (h.timer / h.maxTimer) * 340);
      }
      if (h.timer <= 0 && !h.active) {
        h.active = true;
        h.timer = 0.55;
        this.addShake(6);
        this.spawnBurst(h.x, h.z, 20, h.kind === 'avalanche' ? '#e0f2fe' : '#f97316', 12, 'circle');
        for (const p of this.players) {
          if (!p.alive || p.y > 38) continue;
          if (Math.hypot(p.x - h.x, p.z - h.z) < h.radius) {
            this.damagePlayer(p, 16, h.x);
          }
        }
      }
    }
    this.hazards = this.hazards.filter(
      (h) => h.kind === 'poison_pool' || h.kind === 'steam_vent' || !(h.active && h.timer <= 0),
    );
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.z += pt.vz * dt;
      pt.y = Math.max(0, pt.y + pt.vy * dt);
      pt.rot += pt.vrot * dt;
      if (pt.kind === 'bone') pt.vy -= 560 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const t of this.texts) {
      t.life -= dt;
      t.y += t.vy * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);

    for (const a of this.arcs) {
      a.life -= dt;
    }
    this.arcs = this.arcs.filter((a) => a.life > 0);
  }

  private spawnPickup(
    kind: WorldPickup['kind'],
    x: number,
    z: number,
    value: number,
    relicId?: RelicId,
  ): void {
    this.pickups.push({
      id: this.nextId++,
      kind,
      x,
      z,
      y: 28,
      vy: 280,
      vx: (Math.random() - 0.5) * 90,
      value,
      relicId,
      life: 45,
      bobPhase: Math.random() * 6,
    });
  }

  private spawnBurst(
    x: number,
    z: number,
    y: number,
    color: string,
    count: number,
    kind: Particle['kind'],
  ): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x,
        z,
        y,
        vx: Math.cos(a) * spd,
        vz: Math.sin(a) * spd * 0.4,
        vy: 90 + Math.random() * 200,
        size: 5 + Math.random() * 6,
        color,
        alpha: 1,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        kind,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
        outline: kind !== 'star',
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, size: number): void {
    this.texts.push({
      x,
      y,
      vy: -56,
      text,
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private findNearestEnemy(x: number, z: number, maxRange: number): FighterEnemy | null {
    let best: FighterEnemy | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private findNearestPlayer(x: number, z: number): FighterPlayer | null {
    let best: FighterPlayer | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (!p.alive) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private finishStage(victory: boolean): void {
    this.ended = true;
    this.status = victory ? 'victory' : 'defeat';
    if (victory) {
      this.goldEarned += this.map.goldReward;
      this.audio.playVictory();
    } else {
      this.audio.playDefeat();
    }
    this.audio.stopMusic();

    const xpByHero: Partial<Record<HeroId, number>> = {};
    for (const p of this.players) {
      xpByHero[p.heroId] = (xpByHero[p.heroId] ?? 0) + p.xpEarned + (victory ? this.map.xpReward : 25);
    }

    const evt: StageFinishEvent = {
      mapId: this.map.id,
      victory,
      goldEarned: this.goldEarned,
      xpByHero,
      defeated: this.defeated,
      arenaWave: this.map.isArena ? this.currentWave : 0,
      arenaScore: this.map.isArena ? this.score : 0,
      petsFound: [...this.petsFound],
      relicsFound: [...this.relicsFound],
      weaponsFound: [...this.weaponsFound],
    };
    this.onFinish(evt);
    this.emitHud();
  }

  setEndMeta(newUnlocks: string[], levelUps: string[]): void {
    this.newUnlocks = newUnlocks;
    this.levelUps = levelUps;
    this.emitHud();
  }

  private render(): void {
    if (!this.ctx || !this.map) return;
    renderGameWorld(this.ctx, {
      map: this.map,
      time: this.time,
      camX: this.camX,
      viewW: VIEW_W,
      viewH: VIEW_H,
      shakeX: (Math.random() - 0.5) * this.shakeMag * 2,
      shakeY: (Math.random() - 0.5) * this.shakeMag * 2,
      players: this.players,
      enemies: this.enemies,
      projectiles: this.projectiles,
      pickups: this.pickups,
      mounts: this.mounts,
      spots: this.spots,
      hazards: this.hazards,
      particles: this.particles,
      texts: this.texts,
      arcs: this.arcs,
      lockX: this.lockX,
      bannerText: this.bannerText,
    });
  }

  private emitHud(): void {
    const activeBoss = this.enemies.find((e) => e.boss && e.state !== 'dead') ?? null;
    const goArrow = !this.waveActive && !this.ended && !this.map.isArena && this.currentWave < this.map.waves;
    this.onHud({
      mapId: this.map.id,
      mapName: this.map.name,
      wave: this.currentWave,
      totalWaves: this.map.waves,
      goldEarned: this.goldEarned,
      xpEarned: this.players[0]?.xpEarned ?? 0,
      score: this.score,
      defeated: this.defeated,
      enemiesRemaining: this.enemies.filter((e) => e.state !== 'dead').length,
      goArrow,
      boss: activeBoss
        ? {
            name: activeBoss.name,
            hp: Math.max(0, activeBoss.hp),
            maxHp: activeBoss.maxHp,
            phase: activeBoss.bossPhase,
          }
        : null,
      players: this.players.map((p) => ({
        slot: p.slot,
        heroId: p.heroId,
        name: HERO_MAP[p.heroId].name,
        color: HERO_MAP[p.heroId].color,
        hp: Math.max(0, Math.round(p.hp)),
        maxHp: p.maxHp,
        mp: Math.max(0, Math.round(p.mp)),
        maxMp: p.maxMp,
        level: p.level,
        combo: p.comboCount,
        alive: p.alive,
        buffTimer: p.buffTimer,
        riding: p.ridingHedgehog,
        control: p.control,
        petId: p.petId,
        reviveProgress: p.reviveProgress,
      })),
      bannerText: this.bannerText,
      interactHint: this.interactHint,
      relics: Array.from(this.heldRelics),
      status: this.status,
      newUnlocks: this.newUnlocks,
      levelUps: this.levelUps,
      hornCooldown: Math.ceil(this.hornCooldown),
      carrotStock: this.carrotStock,
      isArena: !!this.map.isArena,
      paused: this.paused,
      gamepadsConnected: this.connectedPadsCount,
    });
  }
}
