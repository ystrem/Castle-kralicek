export type ScreenMode =
  | 'TITLE'
  | 'HERO_SELECT'
  | 'WORLD_MAP'
  | 'ARMORY'
  | 'CUTSCENE'
  | 'PLAYING';

export type HeroId = 'red' | 'blue' | 'green' | 'yellow' | 'pink';
export type ElementType = 'fire' | 'ice' | 'poison' | 'lightning' | 'rainbow';
export type StatKey = 'strength' | 'magic' | 'defense' | 'speed';

export type PetId =
  | 'hedgehog'
  | 'turtle'
  | 'owl'
  | 'bat'
  | 'penguin'
  | 'golden_chick'
  | 'fire_fox'
  | 'mini_dragon';

export type RelicId = 'shovel' | 'horn' | 'golden_key';

export type WeaponId =
  | 'short_sword'
  | 'ice_spear'
  | 'carrot_mace'
  | 'twin_daggers'
  | 'giant_lollipop'
  | 'big_carrot_hammer'
  | 'bone_axe'
  | 'pirate_cutlass'
  | 'frost_halberd'
  | 'flame_blade'
  | 'lucifer_pitchfork';

export type EnemyKind =
  | 'skeleton_foot'
  | 'skeleton_archer'
  | 'skeleton_armored'
  | 'imp'
  | 'coal_devil'
  | 'swamp_skeleton'
  | 'pirate_skeleton'
  | 'frost_skeleton'
  | 'mechanic_devil'
  | 'fire_skeleton'
  | 'elite_devil'
  | 'boss_scout'
  | 'boss_farmer'
  | 'boss_croc'
  | 'boss_bone_knight'
  | 'boss_pirate'
  | 'boss_golem'
  | 'boss_steam'
  | 'boss_hellhound'
  | 'boss_azazel'
  | 'boss_hell_king';

export type PickupKind =
  | 'coin'
  | 'carrot'
  | 'giant_carrot'
  | 'xp_gem'
  | 'relic'
  | 'pet_cage'
  | 'weapon_crate';

export type BiomeId =
  | 'castle'
  | 'carrot_fields'
  | 'forest'
  | 'swamp'
  | 'graveyard'
  | 'pirate_bay'
  | 'ice_mountain'
  | 'factory'
  | 'desert'
  | 'lava_hell'
  | 'dark_castle'
  | 'arena'
  | 'coral'
  | 'mushroom'
  | 'crystal_cave'
  | 'sky_clouds'
  | 'candy';

export interface HeroStats {
  strength: number;
  magic: number;
  defense: number;
  speed: number;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  element: ElementType;
  color: string;
  darkColor: string;
  accentColor: string;
  capeColor: string;
  weaponName: string;
  defaultWeaponId: WeaponId;
  magicName: string;
  magicDesc: string;
  styleDesc: string;
  baseStats: HeroStats;
  cost?: number;
  secret?: boolean;
  unlockHint?: string;
}

export interface PetDef {
  id: PetId;
  name: string;
  foundOnMap: number;
  foundHint: string;
  abilityDesc: string;
  bonusText: string;
  color: string;
  accent: string;
  bonusStats?: Partial<HeroStats>;
  maxHpBonus?: number;
  xpMultiplier?: number;
}

export type WeaponRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type WeaponEffectKind =
  | 'burn'
  | 'freeze'
  | 'poison'
  | 'knockback'
  | 'crit'
  | 'heal'
  | 'shock'
  | 'armor_break';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  desc: string;
  rarity: WeaponRarity;
  rarityLabel: string;
  attackType: string;
  effectLabel: string;
  effectDesc: string;
  effectKind?: WeaponEffectKind;
  damageBonus: number;
  magicBonus: number;
  speedBonus: number;
  cost: number;
  color: string;
  style: 'sword' | 'spear' | 'club' | 'daggers' | 'lollipop' | 'hammer' | 'axe' | 'pitchfork';
  foundOnMap?: number;
}

export interface RelicDef {
  id: RelicId;
  name: string;
  foundOnMap: number;
  desc: string;
  color: string;
}

export interface MapDef {
  id: number;
  biome: BiomeId;
  name: string;
  subtitle: string;
  enemiesLabel: string;
  bossName: string;
  bossKind?: EnemyKind;
  specialMechanic: string;
  waves: number;
  length: number;
  goldReward: number;
  xpReward: number;
  mapX: number; // percentage on world map backdrop
  mapY: number; // percentage on world map backdrop
  hasHedgehogMount?: boolean;
  petUnlock?: PetId;
  relicUnlock?: RelicId;
  weaponUnlock?: WeaponId;
  isArena?: boolean;
  isBonusIsland?: boolean;
  islandName?: string;
  slippery?: boolean;
  conveyor?: boolean;
  hazards?: 'logs' | 'poison' | 'cannons' | 'avalanche' | 'steam' | 'meteors' | 'lava';
}

export type PlayerControl = 'p1' | 'p2' | 'pad1' | 'pad2' | 'pad3' | 'pad4' | 'ai' | 'off';

export interface PlayerSlotConfig {
  slotIndex: number; // 0..3
  control: PlayerControl;
  heroId: HeroId;
}

export interface HeroSaveState {
  level: number;
  xp: number;
  statPoints: number;
  stats: HeroStats;
  equippedWeapon: WeaponId;
  equippedPet: PetId | null;
}

export interface SaveData {
  gold: number;
  unlockedMaps: number; // highest unlocked campaign map (1..12)
  completedMaps: number[];
  unlockedHeroes: HeroId[];
  unlockedPets: PetId[];
  unlockedWeapons: WeaponId[];
  unlockedRelics: RelicId[];
  heroes: Record<HeroId, HeroSaveState>;
  arenaBestWave: number;
  arenaBestScore: number;
  totalDefeated: number;
  seenIntro: boolean;
  seenEnding: boolean;
  muted: boolean;
  musicEnabled: boolean;
  heroShopV2?: boolean;
}

export interface HudPlayerSnapshot {
  slot: number;
  heroId: HeroId;
  name: string;
  color: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  level: number;
  combo: number;
  alive: boolean;
  buffTimer: number;
  riding: boolean;
  control: Exclude<PlayerControl, 'off'>;
  petId: PetId | null;
  reviveProgress: number;
}

export interface HudSnapshot {
  mapId: number;
  mapName: string;
  wave: number;
  totalWaves: number;
  goldEarned: number;
  xpEarned: number;
  score: number;
  defeated: number;
  enemiesRemaining: number;
  goArrow: boolean;
  boss: { name: string; hp: number; maxHp: number; phase: number } | null;
  players: HudPlayerSnapshot[];
  bannerText: string | null;
  interactHint: string | null;
  relics: RelicId[];
  status: 'playing' | 'paused' | 'victory' | 'defeat';
  newUnlocks: string[];
  levelUps: string[];
  hornCooldown: number;
  carrotStock: number;
  isArena: boolean;
  paused: boolean;
  gamepadsConnected: number;
}

export interface CutsceneSlide {
  speaker: string;
  title: string;
  text: string;
  mood: 'castle' | 'attack' | 'quest' | 'victory' | 'feast';
  color: string;
}
