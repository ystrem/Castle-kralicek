import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GameAudio } from '../audio';
import { HEROES, HERO_MAP, PETS, RELICS, WEAPONS, xpNeededForLevel } from '../data';
import { HeroId, PetId, StatKey, WeaponId, WeaponRarity } from '../models';
import { SaveStore } from '../save';
import { PetAvatar } from './pet-avatar';

@Component({
  selector: 'app-armory-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, PetAvatar],
  template: `
    <div class="w-full h-screen flex flex-col bg-[#241914] overflow-hidden">
      <header class="shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 py-2.5 bg-[#3a2214] border-b-[3px] border-[#1e1410]">
        <button
          type="button"
          (click)="back.emit()"
          class="comic-btn px-3.5 py-1.5 rounded-xl bg-[#fbf3df] text-[#1e1410] font-display font-semibold text-sm flex items-center gap-1 whitespace-nowrap"
        >
          <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">arrow_back</mat-icon>
          Zpět
        </button>

        <h1 class="font-display font-bold text-xl sm:text-2xl text-[#facc15] text-ink-shadow-sm truncate">
          Zbrojnice a mazlíčci
        </h1>

        <div class="px-3.5 py-1.5 rounded-xl bg-[#241914] border-2 border-[#1e1410] font-display text-sm text-[#facc15] tabular-nums whitespace-nowrap">
          Zlato: {{ save.state().gold }}
        </div>
      </header>

      <div class="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 p-4 overflow-y-auto comic-scroll max-w-[1380px] w-full mx-auto">
        <!-- Hero Selector Sidebar -->
        <aside class="lg:w-[270px] shrink-0 space-y-2.5">
          <h2 class="font-display text-sm text-[#f5e7c9] px-1">Vyber králíčka</h2>
          @for (h of heroes; track h.id) {
            @let unlocked = save.state().unlockedHeroes.includes(h.id);
            @let hs = save.state().heroes[h.id];
            <button
              type="button"
              (click)="selectHero(h.id)"
              [disabled]="!unlocked"
              class="comic-btn w-full p-2.5 rounded-2xl flex items-center gap-3 text-left"
              [class]="selectedHeroId() === h.id ? 'bg-[#f5b324] text-[#1e1410]' : 'bg-[#fbf3df] text-[#2b1d14]'"
            >
              <div
                class="w-11 h-11 rounded-xl border-2 border-[#1e1410] flex items-center justify-center font-display font-bold text-white shrink-0"
                [style.backgroundColor]="unlocked ? h.color : '#6b7280'"
              >
                @if (unlocked) {
                  {{ hs.level }}
                } @else {
                  <mat-icon class="!text-[20px] !w-[20px] !h-[20px]">lock</mat-icon>
                }
              </div>
              <div class="min-w-0 flex-1">
                <div class="font-display font-bold text-sm truncate">{{ h.name }}</div>
                <div class="text-xs font-semibold opacity-80 truncate">
                  @if (unlocked) {
                    Úr. {{ hs.level }} · Volné body: {{ hs.statPoints }}
                  } @else if (h.cost) {
                    Koupit: {{ h.cost }} zlata
                  } @else {
                    Tajná postava
                  }
                </div>
              </div>
            </button>
          }

          <!-- Relics Box -->
          <div class="wood-panel rounded-2xl p-3.5 mt-4 space-y-2">
            <div class="font-display text-sm text-[#facc15]">Tajné předměty</div>
            @for (r of relics; track r.id) {
              @let has = save.state().unlockedRelics.includes(r.id);
              <div
                class="p-2 rounded-xl border-2 border-[#1e1410] text-xs"
                [class]="has ? 'bg-[#fbf3df] text-[#2b1d14]' : 'bg-[#2a1a10] text-[#b8a389]'"
              >
                <div class="font-display font-bold flex items-center justify-between">
                  <span>{{ r.name }}</span>
                  <span>{{ has ? 'Nalezeno' : 'Mapa ' + r.foundOnMap }}</span>
                </div>
                <div class="mt-0.5 leading-snug opacity-85">{{ r.desc }}</div>
              </div>
            }
          </div>
        </aside>

        <!-- Main Upgrade / Weapons / Pets Panel -->
        <main class="flex-1 min-w-0 space-y-4">
          <!-- Stats Card -->
          @if (selectedHero(); as hero) {
            @let hs = save.state().heroes[hero.id];
            <section class="parchment-panel rounded-3xl p-5">
              <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 class="font-display font-bold text-2xl text-[#2b1d14]">{{ hero.name }}</h2>
                  <p class="text-xs font-bold text-[#6e452b]">
                    {{ hero.title }} · {{ hero.magicName }} · XP {{ hs.xp }}/{{ xpNeeded(hs.level) }}
                  </p>
                </div>
                <div class="px-3.5 py-1.5 rounded-xl border-2 border-[#1e1410] bg-[#fef3c7] font-display font-bold text-sm text-[#92400e] tabular-nums">
                  Volné body: {{ hs.statPoints }}
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                @for (row of statRows; track row.key) {
                  @let val = hs.stats[row.key];
                  <div class="flex items-center gap-3 p-3 rounded-2xl bg-[#e8d5ad] border-2 border-[#1e1410]">
                    <div
                      class="w-10 h-10 rounded-xl border-2 border-[#1e1410] flex items-center justify-center text-white shrink-0"
                      [style.backgroundColor]="row.color"
                    >
                      <mat-icon class="!text-[20px] !w-[20px] !h-[20px]">{{ row.icon }}</mat-icon>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center justify-between text-xs font-bold mb-1">
                        <span>{{ row.label }}</span>
                        <span class="tabular-nums">{{ val }} / 25</span>
                      </div>
                      <div class="w-full h-2.5 bg-[#3a2214]/20 rounded-full overflow-hidden border border-[#1e1410]">
                        <div
                          class="h-full transition-all"
                          [style.width.%]="(val / 25) * 100"
                          [style.backgroundColor]="row.color"
                        ></div>
                      </div>
                    </div>
                    <button
                      type="button"
                      (click)="upgrade(row.key)"
                      [disabled]="hs.statPoints <= 0 || val >= 25"
                      class="comic-btn w-9 h-9 rounded-xl bg-[#22c55e] text-[#1e1410] font-display font-bold text-lg flex items-center justify-center shrink-0"
                      [attr.aria-label]="'Vylepšit ' + row.label"
                    >
                      +
                    </button>
                  </div>
                }
              </div>
            </section>

            <!-- Segmented Tabs: Weapons / Weapon Table / Pets -->
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="activeTab.set('table')"
                class="comic-btn px-4 py-2 rounded-xl font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap"
                [class]="activeTab() === 'table' ? 'bg-[#e54337] text-white' : 'bg-[#4b2d1a] text-[#fef7e6]'"
              >
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">table_chart</mat-icon>
                Tabulka zbraní
              </button>
              <button
                type="button"
                (click)="activeTab.set('weapons')"
                class="comic-btn px-4 py-2 rounded-xl font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap"
                [class]="activeTab() === 'weapons' ? 'bg-[#f5b324] text-[#1e1410]' : 'bg-[#4b2d1a] text-[#fef7e6]'"
              >
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">swords</mat-icon>
                Karty zbraní ({{ save.state().unlockedWeapons.length }}/{{ weapons.length }})
              </button>
              <button
                type="button"
                (click)="activeTab.set('pets')"
                class="comic-btn px-4 py-2 rounded-xl font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap"
                [class]="activeTab() === 'pets' ? 'bg-[#22c55e] text-[#1e1410]' : 'bg-[#4b2d1a] text-[#fef7e6]'"
              >
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">pets</mat-icon>
                Mazlíčci ({{ save.state().unlockedPets.length }}/{{ pets.length }})
              </button>
            </div>

            @if (activeTab() === 'table') {
              <section class="parchment-panel rounded-3xl p-4 sm:p-5 space-y-3.5 pb-5">
                <div class="flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <h3 class="font-display font-bold text-xl text-[#2b1d14]">Přehled speciálních zbraní</h3>
                    <p class="text-xs font-semibold text-[#5b3822]">
                      Porovnání typů útoků, vzácnosti, statistik a bojových efektů.
                    </p>
                  </div>
                  <div class="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#e8d5ad] border-2 border-[#1e1410]">
                    @for (rf of rarityFilters; track rf.value) {
                      <button
                        type="button"
                        (click)="setRarityFilter(rf.value)"
                        class="px-2.5 py-1 rounded-lg font-display font-bold text-xs whitespace-nowrap transition-colors"
                        [class]="rarityFilter() === rf.value ? 'bg-[#2b1d14] text-[#facc15]' : 'text-[#4b2d1a] hover:bg-[#fbf3df]'"
                      >
                        {{ rf.label }}
                      </button>
                    }
                  </div>
                </div>

                <div class="overflow-x-auto rounded-2xl border-2 border-[#1e1410] bg-[#fffaf0]">
                  <table class="w-full text-left border-collapse min-w-[760px]">
                    <thead>
                      <tr class="bg-[#3a2214] text-[#facc15] font-display text-xs tracking-wide">
                        <th class="py-2.5 px-3">Zbraň</th>
                        <th class="py-2.5 px-3">Vzácnost</th>
                        <th class="py-2.5 px-3">Typ útoku</th>
                        <th class="py-2.5 px-3 text-center">Síla</th>
                        <th class="py-2.5 px-3 text-center">Magie</th>
                        <th class="py-2.5 px-3 text-center">Rychl.</th>
                        <th class="py-2.5 px-3">Speciální efekt</th>
                        <th class="py-2.5 px-3 text-right">Stav / Akce</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1e1410]/15 text-xs font-semibold text-[#2b1d14]">
                      @for (w of filteredWeapons(); track w.id) {
                        @let owned = save.state().unlockedWeapons.includes(w.id);
                        @let equipped = hs.equippedWeapon === w.id;
                        <tr [class]="equipped ? 'bg-[#fef3c7]' : 'hover:bg-[#f7ecd2]/60'">
                          <td class="py-2.5 px-3">
                            <div class="flex items-center gap-2">
                              <span
                                class="w-3.5 h-3.5 rounded-full border-2 border-[#1e1410] shrink-0"
                                [style.backgroundColor]="w.color"
                              ></span>
                              <div>
                                <div class="font-display font-bold text-sm leading-tight">{{ w.name }}</div>
                                @if (w.foundOnMap) {
                                  <div class="text-[11px] text-[#6e452b]">Mapa {{ w.foundOnMap }}</div>
                                }
                              </div>
                            </div>
                          </td>
                          <td class="py-2.5 px-3 whitespace-nowrap">
                            <span class="font-display font-bold" [style.color]="rarityColor(w.rarity)">
                              {{ w.rarityLabel }}
                            </span>
                          </td>
                          <td class="py-2.5 px-3 whitespace-nowrap text-[#3a2214]">
                            {{ w.attackType }}
                          </td>
                          <td class="py-2.5 px-3 text-center font-display font-bold text-[#b91c1c] tabular-nums">
                            +{{ w.damageBonus }}
                          </td>
                          <td class="py-2.5 px-3 text-center font-display font-bold text-[#1d4ed8] tabular-nums">
                            +{{ w.magicBonus }}
                          </td>
                          <td class="py-2.5 px-3 text-center font-display font-bold text-[#a16207] tabular-nums">
                            +{{ w.speedBonus }}
                          </td>
                          <td class="py-2.5 px-3 max-w-[230px]">
                            <div class="font-display font-bold text-[#1e1410]">{{ w.effectLabel }}</div>
                            <div class="text-[11px] text-[#5b3822] leading-snug">{{ w.effectDesc }}</div>
                          </td>
                          <td class="py-2.5 px-3 text-right whitespace-nowrap">
                            @if (equipped) {
                              <span class="font-display font-bold text-[#15803d]">Vybaveno</span>
                            } @else if (owned) {
                              <button
                                type="button"
                                (click)="equipWeapon(w.id)"
                                class="comic-btn px-3 py-1 rounded-lg bg-[#f5b324] text-[#1e1410] font-display font-bold text-[11px]"
                              >
                                Nasadit
                              </button>
                            } @else {
                              <button
                                type="button"
                                (click)="buyWeapon(w.id)"
                                [disabled]="save.state().gold < w.cost"
                                class="comic-btn px-3 py-1 rounded-lg bg-[#e54337] text-white font-display font-bold text-[11px] tabular-nums"
                              >
                                {{ w.cost }} zlata
                              </button>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </section>
            } @else if (activeTab() === 'weapons') {
              <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 pb-4">
                @for (w of weapons; track w.id) {
                  @let owned = save.state().unlockedWeapons.includes(w.id);
                  @let equipped = hs.equippedWeapon === w.id;
                  <div
                    class="rounded-2xl p-3.5 border-[3px] border-[#1e1410] flex flex-col justify-between gap-2.5 text-[#2b1d14]"
                    [class]="equipped ? 'bg-[#fef3c7]' : 'bg-[#fbf3df]'"
                  >
                    <div>
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          <div class="font-display font-bold text-base leading-tight">{{ w.name }}</div>
                          <div class="text-[11px] font-bold mt-0.5" [style.color]="rarityColor(w.rarity)">
                            {{ w.rarityLabel }} · {{ w.attackType }}
                          </div>
                        </div>
                        <span
                          class="w-4 h-4 rounded-full border-2 border-[#1e1410] shrink-0 mt-0.5"
                          [style.backgroundColor]="w.color"
                        ></span>
                      </div>
                      <p class="text-xs font-semibold text-[#5b3822] mt-1.5">{{ w.effectLabel }}: {{ w.effectDesc }}</p>
                      <div class="text-xs font-bold text-[#9a3412] mt-2 tabular-nums">
                        Síla +{{ w.damageBonus }} · Magie +{{ w.magicBonus }} · Rychlost +{{ w.speedBonus }}
                      </div>
                    </div>

                    @if (equipped) {
                      <div class="text-center py-1.5 rounded-xl bg-[#22c55e]/25 border-2 border-[#15803d] font-display font-bold text-xs text-[#15803d]">
                        Vybaveno
                      </div>
                    } @else if (owned) {
                      <button
                        type="button"
                        (click)="equipWeapon(w.id)"
                        class="comic-btn py-2 rounded-xl bg-[#f5b324] text-[#1e1410] font-display font-bold text-xs"
                      >
                        Nasadit
                      </button>
                    } @else {
                      <button
                        type="button"
                        (click)="buyWeapon(w.id)"
                        [disabled]="save.state().gold < w.cost"
                        class="comic-btn py-2 rounded-xl bg-[#e54337] text-white font-display font-bold text-xs tabular-nums"
                      >
                        Koupit za {{ w.cost }} zlata
                      </button>
                    }
                  </div>
                }
              </div>
            } @else {
              <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 pb-4">
                @for (pet of pets; track pet.id) {
                  @let owned = save.state().unlockedPets.includes(pet.id);
                  @let equipped = hs.equippedPet === pet.id;
                  <div
                    class="rounded-2xl p-3.5 border-[3px] border-[#1e1410] flex flex-col justify-between gap-2.5 text-[#2b1d14]"
                    [class]="equipped ? 'bg-[#dcfce7]' : owned ? 'bg-[#fbf3df]' : 'bg-[#d6c9ae]'"
                  >
                    <div>
                      <div class="flex items-center gap-3">
                        <app-pet-avatar [petId]="pet.id" [locked]="!owned" />
                        <div class="min-w-0">
                          <div class="font-display font-bold text-base leading-tight truncate">{{ pet.name }}</div>
                          <div class="text-[11px] font-bold text-[#15803d]">{{ pet.bonusText }}</div>
                        </div>
                      </div>
                      <p class="text-xs font-semibold text-[#5b3822] mt-2">{{ pet.abilityDesc }}</p>
                      @if (!owned) {
                        <div class="text-[11px] font-bold text-[#9a3412] mt-1">
                          Kde najít: {{ pet.foundHint }}
                        </div>
                      }
                    </div>

                    @if (equipped) {
                      <button
                        type="button"
                        (click)="equipPet(null)"
                        class="comic-btn py-2 rounded-xl bg-[#e8d5ad] text-[#2b1d14] font-display font-bold text-xs"
                      >
                        Sundat mazlíčka
                      </button>
                    } @else if (owned) {
                      <button
                        type="button"
                        (click)="equipPet(pet.id)"
                        class="comic-btn py-2 rounded-xl bg-[#22c55e] text-[#1e1410] font-display font-bold text-xs"
                      >
                        Vzít s sebou
                      </button>
                    } @else {
                      <div class="text-center py-1.5 rounded-xl bg-[#1e1410]/15 font-display text-xs text-[#5b3822]">
                        Najdi na Mapě {{ pet.foundOnMap }}
                      </div>
                    }
                  </div>
                }
              </div>
            }
          }
        </main>
      </div>
    </div>
  `,
})
export class ArmoryScreen implements OnInit {
  readonly save = inject(SaveStore);
  private readonly audio = inject(GameAudio);

  readonly initialTab = input<'table' | 'weapons' | 'pets'>('table');
  readonly back = output<void>();

  readonly heroes = HEROES;
  readonly weapons = WEAPONS;
  readonly pets = PETS;
  readonly relics = RELICS;

  readonly selectedHeroId = signal<HeroId>('red');
  readonly activeTab = signal<'table' | 'weapons' | 'pets'>('table');
  readonly rarityFilter = signal<'all' | WeaponRarity>('all');

  readonly rarityFilters: { value: 'all' | WeaponRarity; label: string }[] = [
    { value: 'all', label: 'Vše' },
    { value: 'common', label: 'Běžná' },
    { value: 'rare', label: 'Vzácná' },
    { value: 'epic', label: 'Epická' },
    { value: 'legendary', label: 'Legendární' },
  ];

  readonly filteredWeapons = computed(() => {
    const f = this.rarityFilter();
    if (f === 'all') return this.weapons;
    return this.weapons.filter((w) => w.rarity === f);
  });

  readonly selectedHero = computed(() => HERO_MAP[this.selectedHeroId()]);

  readonly statRows: { key: StatKey; label: string; color: string; icon: string }[] = [
    { key: 'strength', label: 'Síla (útok)', color: '#dc2626', icon: 'fitness_center' },
    { key: 'magic', label: 'Magie (kouzla)', color: '#2563eb', icon: 'auto_fix_high' },
    { key: 'defense', label: 'Obrana (životy)', color: '#16a34a', icon: 'shield' },
    { key: 'speed', label: 'Rychlost (pohyb)', color: '#ca8a04', icon: 'bolt' },
  ];

  ngOnInit(): void {
    this.activeTab.set(this.initialTab());
  }

  setRarityFilter(value: 'all' | WeaponRarity): void {
    this.audio.playClick();
    this.rarityFilter.set(value);
  }

  rarityColor(rarity: WeaponRarity): string {
    switch (rarity) {
      case 'common':
        return '#57534e';
      case 'rare':
        return '#0369a1';
      case 'epic':
        return '#7e22ce';
      case 'legendary':
        return '#b91c1c';
    }
  }

  xpNeeded(level: number): number {
    return xpNeededForLevel(level);
  }

  selectHero(id: HeroId): void {
    if (!this.save.state().unlockedHeroes.includes(id)) return;
    this.audio.playClick();
    this.selectedHeroId.set(id);
  }

  upgrade(stat: StatKey): void {
    if (this.save.upgradeStat(this.selectedHeroId(), stat)) {
      this.audio.playCoin();
    }
  }

  buyWeapon(id: WeaponId): void {
    if (this.save.buyWeapon(id)) {
      this.save.equipWeapon(this.selectedHeroId(), id);
      this.audio.playVictory();
    }
  }

  equipWeapon(id: WeaponId): void {
    this.audio.playClick();
    this.save.equipWeapon(this.selectedHeroId(), id);
  }

  equipPet(id: PetId | null): void {
    this.audio.playClick();
    this.save.equipPet(this.selectedHeroId(), id);
  }
}
