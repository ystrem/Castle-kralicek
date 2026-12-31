import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  HERO_MAP,
  PET_MAP,
  WEAPON_MAP,
  xpNeededForLevel,
} from './data';
import {
  HeroId,
  HeroSaveState,
  PetId,
  RelicId,
  SaveData,
  StatKey,
  WeaponId,
} from './models';

const STORAGE_KEY = 'castle_kralicek_save_v1';

function createInitialHeroState(id: HeroId): HeroSaveState {
  const def = HERO_MAP[id];
  return {
    level: 1,
    xp: 0,
    statPoints: 2, // Give 2 starter points so RPG upgrades feel immediately fun!
    stats: { ...def.baseStats },
    equippedWeapon: def.defaultWeaponId,
    equippedPet: null,
  };
}

function createDefaultSave(): SaveData {
  return {
    gold: 60,
    unlockedMaps: 1,
    completedMaps: [],
    unlockedHeroes: ['red'],
    unlockedPets: [],
    unlockedWeapons: [
      'short_sword',
      'ice_spear',
      'carrot_mace',
      'twin_daggers',
      'giant_lollipop',
    ],
    unlockedRelics: [],
    heroes: {
      red: createInitialHeroState('red'),
      blue: createInitialHeroState('blue'),
      green: createInitialHeroState('green'),
      yellow: createInitialHeroState('yellow'),
      pink: createInitialHeroState('pink'),
    },
    arenaBestWave: 0,
    arenaBestScore: 0,
    totalDefeated: 0,
    seenIntro: false,
    seenEnding: false,
    muted: false,
    musicEnabled: true,
    heroShopV2: true,
  };
}

@Injectable({ providedIn: 'root' })
export class SaveStore {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly state = signal<SaveData>(this.load());

  private load(): SaveData {
    if (!this.isBrowser) return createDefaultSave();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const base = createDefaultSave();
      const migratedHeroes = parsed.heroShopV2
        ? (parsed.unlockedHeroes ?? ['red'])
        : ['red', ...(parsed.unlockedHeroes?.includes('pink') ? ['pink'] : [])];
      const next: SaveData = {
        ...base,
        ...parsed,
        unlockedHeroes: migratedHeroes as HeroId[],
        heroShopV2: true,
        heroes: {
          red: { ...base.heroes.red, ...parsed.heroes?.red, stats: { ...base.heroes.red.stats, ...parsed.heroes?.red?.stats } },
          blue: { ...base.heroes.blue, ...parsed.heroes?.blue, stats: { ...base.heroes.blue.stats, ...parsed.heroes?.blue?.stats } },
          green: { ...base.heroes.green, ...parsed.heroes?.green, stats: { ...base.heroes.green.stats, ...parsed.heroes?.green?.stats } },
          yellow: { ...base.heroes.yellow, ...parsed.heroes?.yellow, stats: { ...base.heroes.yellow.stats, ...parsed.heroes?.yellow?.stats } },
          pink: { ...base.heroes.pink, ...parsed.heroes?.pink, stats: { ...base.heroes.pink.stats, ...parsed.heroes?.pink?.stats } },
        },
      };
      if (!parsed.heroShopV2) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }
      return next;
    } catch {
      return createDefaultSave();
    }
  }

  private persist(next: SaveData): void {
    this.state.set(next);
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  markIntroSeen(): void {
    this.persist({ ...this.state(), seenIntro: true });
  }

  markEndingSeen(): void {
    this.persist({ ...this.state(), seenEnding: true });
  }

  toggleMute(): void {
    const cur = this.state();
    this.persist({ ...cur, muted: !cur.muted });
  }

  toggleMusic(): void {
    const cur = this.state();
    this.persist({ ...cur, musicEnabled: !cur.musicEnabled });
  }

  upgradeStat(heroId: HeroId, stat: StatKey): boolean {
    const cur = this.state();
    const hero = cur.heroes[heroId];
    if (hero.statPoints <= 0 || hero.stats[stat] >= 25) return false;
    const nextHero: HeroSaveState = {
      ...hero,
      statPoints: hero.statPoints - 1,
      stats: { ...hero.stats, [stat]: hero.stats[stat] + 1 },
    };
    this.persist({
      ...cur,
      heroes: { ...cur.heroes, [heroId]: nextHero },
    });
    return true;
  }

  equipWeapon(heroId: HeroId, weaponId: WeaponId): boolean {
    const cur = this.state();
    if (!cur.unlockedWeapons.includes(weaponId)) return false;
    this.persist({
      ...cur,
      heroes: {
        ...cur.heroes,
        [heroId]: { ...cur.heroes[heroId], equippedWeapon: weaponId },
      },
    });
    return true;
  }

  buyWeapon(weaponId: WeaponId): boolean {
    const cur = this.state();
    if (cur.unlockedWeapons.includes(weaponId)) return false;
    const weapon = WEAPON_MAP[weaponId];
    if (!weapon || cur.gold < weapon.cost) return false;
    this.persist({
      ...cur,
      gold: cur.gold - weapon.cost,
      unlockedWeapons: [...cur.unlockedWeapons, weaponId],
    });
    return true;
  }

  equipPet(heroId: HeroId, petId: PetId | null): void {
    const cur = this.state();
    if (petId !== null && !cur.unlockedPets.includes(petId)) return;
    this.persist({
      ...cur,
      heroes: {
        ...cur.heroes,
        [heroId]: { ...cur.heroes[heroId], equippedPet: petId },
      },
    });
  }

  buyHero(heroId: HeroId): boolean {
    const cur = this.state();
    if (cur.unlockedHeroes.includes(heroId)) return false;
    const cost = HERO_MAP[heroId]?.cost ?? 0;
    if (cur.gold < cost) return false;
    this.persist({
      ...cur,
      gold: cur.gold - cost,
      unlockedHeroes: [...cur.unlockedHeroes, heroId],
    });
    return true;
  }

  unlockPinkHero(spendGold = false): boolean {
    if (spendGold) {
      return this.buyHero('pink');
    }
    const cur = this.state();
    if (cur.unlockedHeroes.includes('pink')) return false;
    this.persist({
      ...cur,
      unlockedHeroes: [...cur.unlockedHeroes, 'pink'],
    });
    return true;
  }

  grantPet(petId: PetId): boolean {
    const cur = this.state();
    if (cur.unlockedPets.includes(petId)) return false;
    this.persist({
      ...cur,
      unlockedPets: [...cur.unlockedPets, petId],
    });
    return true;
  }

  grantRelic(relicId: RelicId): boolean {
    const cur = this.state();
    if (cur.unlockedRelics.includes(relicId)) return false;
    this.persist({
      ...cur,
      unlockedRelics: [...cur.unlockedRelics, relicId],
    });
    return true;
  }

  grantWeapon(weaponId: WeaponId): boolean {
    const cur = this.state();
    if (cur.unlockedWeapons.includes(weaponId)) return false;
    this.persist({
      ...cur,
      unlockedWeapons: [...cur.unlockedWeapons, weaponId],
    });
    return true;
  }

  applyStageResult(params: {
    mapId: number;
    victory: boolean;
    goldEarned: number;
    xpByHero: Partial<Record<HeroId, number>>;
    defeated: number;
    arenaWave?: number;
    arenaScore?: number;
    petsFound: PetId[];
    relicsFound: RelicId[];
    weaponsFound: WeaponId[];
  }): { newUnlocks: string[]; levelUps: string[] } {
    const cur = this.state();
    const newUnlocks: string[] = [];
    const levelUps: string[] = [];

    const completedMaps = new Set(cur.completedMaps);
    let unlockedMaps = cur.unlockedMaps;
    const unlockedHeroes = new Set(cur.unlockedHeroes);
    const unlockedPets = new Set(cur.unlockedPets);
    const unlockedRelics = new Set(cur.unlockedRelics);
    const unlockedWeapons = new Set(cur.unlockedWeapons);

    for (const p of params.petsFound) {
      if (!unlockedPets.has(p)) {
        unlockedPets.add(p);
        newUnlocks.push(`Mazlíček: ${PET_MAP[p].name}`);
      }
    }
    for (const r of params.relicsFound) {
      if (!unlockedRelics.has(r)) {
        unlockedRelics.add(r);
        newUnlocks.push(
          `Tajný předmět: ${r === 'shovel' ? 'Lopata' : r === 'horn' ? 'Kouzelný roh' : 'Zlatý klíč'}`,
        );
      }
    }
    for (const w of params.weaponsFound) {
      if (!unlockedWeapons.has(w)) {
        unlockedWeapons.add(w);
        newUnlocks.push(`Zbraň: ${WEAPON_MAP[w].name}`);
      }
    }

    if (params.victory && params.mapId !== 12) {
      completedMaps.add(params.mapId);
      if (params.mapId < 12 && params.mapId + 1 > unlockedMaps) {
        unlockedMaps = Math.min(12, params.mapId + 1);
      }
      if ((params.mapId === 11 || params.mapId === 17) && !unlockedHeroes.has('pink')) {
        unlockedHeroes.add('pink');
        newUnlocks.push('Tajný hrdina: Růžový králíček!');
      }
    }

    const nextHeroes: Record<HeroId, HeroSaveState> = { ...cur.heroes };
    for (const [heroIdStr, gain] of Object.entries(params.xpByHero)) {
      const heroId = heroIdStr as HeroId;
      if (!gain || gain <= 0) continue;
      const hs = { ...nextHeroes[heroId], stats: { ...nextHeroes[heroId].stats } };
      hs.xp += gain;
      let leveled = 0;
      while (hs.xp >= xpNeededForLevel(hs.level) && hs.level < 30) {
        hs.xp -= xpNeededForLevel(hs.level);
        hs.level += 1;
        hs.statPoints += 2;
        leveled += 1;
      }
      if (leveled > 0) {
        levelUps.push(`${HERO_MAP[heroId].name} dosáhl úrovně ${hs.level}! (+${leveled * 2} body)`);
      }
      nextHeroes[heroId] = hs;
    }

    this.persist({
      ...cur,
      gold: cur.gold + Math.max(0, Math.floor(params.goldEarned)),
      unlockedMaps,
      completedMaps: Array.from(completedMaps),
      unlockedHeroes: Array.from(unlockedHeroes),
      unlockedPets: Array.from(unlockedPets),
      unlockedRelics: Array.from(unlockedRelics),
      unlockedWeapons: Array.from(unlockedWeapons),
      heroes: nextHeroes,
      totalDefeated: cur.totalDefeated + params.defeated,
      arenaBestWave: Math.max(cur.arenaBestWave, params.arenaWave ?? 0),
      arenaBestScore: Math.max(cur.arenaBestScore, params.arenaScore ?? 0),
    });

    return { newUnlocks, levelUps };
  }

  resetAll(): void {
    this.persist(createDefaultSave());
  }
}
