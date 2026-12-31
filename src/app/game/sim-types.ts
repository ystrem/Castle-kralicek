import {
  EnemyKind,
  HeroId,
  MapDef,
  PetId,
  PickupKind,
  PlayerControl,
  RelicId,
  WeaponId,
} from './models';

export const LANE_MIN_Z = 345;
export const LANE_MAX_Z = 615;
export const GRAVITY = 1580;

export interface FighterPlayer {
  id: number;
  slot: number;
  control: Exclude<PlayerControl, 'off'>;
  heroId: HeroId;
  x: number;
  z: number;
  y: number; // height above ground
  vx: number;
  vz: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  strength: number;
  magic: number;
  defense: number;
  speed: number;
  level: number;
  weaponId: WeaponId;
  petId: PetId | null;
  alive: boolean;
  reviveProgress: number;
  state: 'idle' | 'walk' | 'attack' | 'heavy' | 'magic' | 'hurt' | 'block' | 'down';
  stateTimer: number;
  attackSeq: number;
  attackHitIds: Set<number>;
  invulnTimer: number;
  comboCount: number;
  comboTimer: number;
  buffTimer: number; // Giant Carrot muscle form!
  ridingHedgehog: boolean;
  animTime: number;
  petX: number;
  petZ: number;
  petY: number;
  petTimer: number;
  xpMultiplier: number;
  hasImmunity: boolean;
  poisonTick: number;
  aiThinkTimer: number;
  aiAttackCooldown: number;
  magicCooldown: number;
  dashCooldown: number;
  xpEarned: number;
  flashTimer: number;
  hurtAngle: number;
}

export interface FighterEnemy {
  id: number;
  kind: EnemyKind;
  name: string;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  radius: number;
  height: number;
  score: number;
  gold: number;
  xp: number;
  color: string;
  accent: string;
  boss: boolean;
  armored: boolean;
  ranged: boolean;
  weakToIce: boolean;
  rider: boolean;
  state: 'idle' | 'walk' | 'windup' | 'attack' | 'hurt' | 'dead';
  stateTimer: number;
  attackCooldown: number;
  frozenTimer: number;
  burnTimer: number;
  poisonTimer: number;
  statusTick: number;
  flashTimer: number;
  animTime: number;
  bossPhase: number;
  bossSpecialTimer: number;
  didHit: boolean;
  chargeDir: 1 | -1;
  deathTimer: number;
}

export interface Projectile {
  id: number;
  owner: 'player' | 'enemy';
  kind:
    | 'fire'
    | 'ice'
    | 'poison_cloud'
    | 'falling_carrot'
    | 'lightning_bolt'
    | 'rainbow_wave'
    | 'plushie'
    | 'arrow'
    | 'ember'
    | 'cannonball'
    | 'snowball'
    | 'dragon_fire'
    | 'lava_orb'
    | 'bomb';
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  damage: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  element?: 'fire' | 'ice' | 'poison' | 'lightning' | 'rainbow';
  hitIds: Set<number>;
  sourceSlot?: number;
}

export interface WorldPickup {
  id: number;
  kind: PickupKind;
  x: number;
  z: number;
  y: number;
  vy: number;
  vx: number;
  value: number;
  petId?: PetId;
  relicId?: RelicId;
  weaponId?: WeaponId;
  life: number;
  bobPhase: number;
}

export interface HedgehogMount {
  id: number;
  x: number;
  z: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  riddenBy: number | null;
  animTime: number;
}

export interface InteractiveSpot {
  id: number;
  kind: 'dig' | 'chest' | 'shrine' | 'pet_cage' | 'carrot_patch';
  x: number;
  z: number;
  used: boolean;
  label: string;
  petId?: PetId;
  weaponId?: WeaponId;
  relicId?: RelicId;
  animTime: number;
}

export interface StageHazard {
  id: number;
  kind: 'log' | 'poison_pool' | 'cannon_target' | 'avalanche' | 'steam_vent' | 'meteor' | 'lava_geyser';
  x: number;
  z: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  active: boolean;
  hitIds: Set<number>;
}

export interface Particle {
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'circle' | 'star' | 'spark' | 'smoke' | 'bone' | 'ring' | 'heart' | 'snowflake' | 'carrot_bit' | 'plush';
  rot: number;
  vrot: number;
  outline?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface LightningArc {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
  color: string;
}

export interface WorldRenderState {
  map: MapDef;
  time: number;
  camX: number;
  viewW: number;
  viewH: number;
  shakeX: number;
  shakeY: number;
  players: FighterPlayer[];
  enemies: FighterEnemy[];
  projectiles: Projectile[];
  pickups: WorldPickup[];
  mounts: HedgehogMount[];
  spots: InteractiveSpot[];
  hazards: StageHazard[];
  particles: Particle[];
  texts: FloatingText[];
  arcs: LightningArc[];
  lockX: number | null;
  bannerText: string | null;
}
