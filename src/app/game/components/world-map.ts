import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GameAudio } from '../audio';
import { MAPS, PET_MAP, RELIC_MAP } from '../data';
import { MapDef } from '../models';
import { SaveStore } from '../save';

@Component({
  selector: 'app-world-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="w-full h-screen flex flex-col bg-[#241914] overflow-hidden">
      <!-- Top Bar -->
      <header class="shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 py-2.5 bg-[#3a2214] border-b-[3px] border-[#1e1410]">
        <button
          type="button"
          (click)="back.emit()"
          class="comic-btn px-3.5 py-1.5 rounded-xl bg-[#fbf3df] text-[#1e1410] font-display font-semibold text-sm flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">arrow_back</mat-icon>
          Hrdinové
        </button>

        <h1 class="font-display font-bold text-xl sm:text-2xl text-[#facc15] text-ink-shadow-sm truncate">
          Světová mapa
        </h1>

        <div class="flex items-center gap-2 shrink-0">
          <div class="px-3 py-1.5 rounded-xl bg-[#241914] border-2 border-[#1e1410] font-display text-sm text-[#facc15] tabular-nums whitespace-nowrap">
            Zlato: {{ save.state().gold }}
          </div>
          <button
            type="button"
            (click)="openArmory.emit()"
            class="comic-btn px-3.5 py-1.5 rounded-xl bg-[#f5b324] text-[#1e1410] font-display font-semibold text-sm flex items-center gap-1.5 whitespace-nowrap"
          >
            <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">shield</mat-icon>
            Zbrojnice
          </button>
        </div>
      </header>

      <!-- Main Map + Stage Drawer -->
      <div class="flex-1 min-h-0 flex flex-col lg:flex-row">
        <!-- Illustrated Interactive World Map -->
        <div class="relative flex-1 min-h-[300px] bg-[#1e1410] overflow-hidden flex items-center justify-center">
          <div class="relative w-full h-full max-w-[1440px] max-h-[820px] aspect-video">
            <img
              src="/images/world_map_islands.jpg"
              alt="Souostroví Castle Králíček"
              class="w-full h-full object-cover select-none pointer-events-none"
              referrerpolicy="no-referrer"
            />
            <div class="absolute inset-0 bg-black/5 pointer-events-none"></div>

            <!-- Dashed Sea Routes connecting the islands (Castle Crashers style!) -->
            <svg
              class="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              @for (r of routeSegments; track r.id) {
                <line
                  [attr.x1]="r.x1"
                  [attr.y1]="r.y1"
                  [attr.x2]="r.x2"
                  [attr.y2]="r.y2"
                  stroke="#1e1410"
                  stroke-width="0.9"
                  stroke-dasharray="1.8 1.5"
                  stroke-linecap="round"
                  opacity="0.55"
                />
                <line
                  [attr.x1]="r.x1"
                  [attr.y1]="r.y1"
                  [attr.x2]="r.x2"
                  [attr.y2]="r.y2"
                  [attr.stroke]="r.bonus ? '#fef08a' : '#fff8e1'"
                  stroke-width="0.48"
                  stroke-dasharray="1.8 1.5"
                  stroke-linecap="round"
                  opacity="0.95"
                />
              }
            </svg>

            <!-- 17 Clickable Island Stage Pins -->
            @for (m of maps; track m.id) {
              @let unlocked = isUnlocked(m);
              @let completed = isCompleted(m.id);
              @let selected = selectedMapId() === m.id;
              <button
                type="button"
                (click)="selectMap(m)"
                [style.left.%]="m.mapX"
                [style.top.%]="m.mapY"
                [class]="selected ? 'map-node-active z-20' : 'z-10 hover:scale-110 transition-transform'"
                class="absolute -translate-x-1/2 -translate-y-1/2 group focus-visible:outline-none"
                [attr.aria-label]="m.id + '. ' + m.name"
              >
                <div
                  class="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-[3px] border-[#1e1410] shadow-[0_3px_0_#1e1410] flex items-center justify-center font-display font-bold text-xs sm:text-sm transition-colors"
                  [class]="selected
                    ? 'bg-[#facc15] text-[#1e1410] ring-4 ring-white/85'
                    : completed
                      ? 'bg-[#22c55e] text-[#1e1410]'
                      : m.isArena
                        ? 'bg-[#ec6ea8] text-[#1e1410]'
                        : m.isBonusIsland
                          ? 'bg-[#14b8a6] text-white ring-2 ring-[#fef08a]/80'
                          : unlocked
                            ? 'bg-[#e54337] text-white'
                            : 'bg-[#4b5563] text-[#d1d5db]'"
                >
                  @if (completed) {
                    <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">check</mat-icon>
                  } @else if (!unlocked) {
                    <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">lock</mat-icon>
                  } @else if (m.isArena) {
                    <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">emoji_events</mat-icon>
                  } @else if (m.isBonusIsland) {
                    <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">star</mat-icon>
                  } @else {
                    {{ m.id }}
                  }
                </div>
                <span
                  class="hidden sm:block absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-0.5 rounded-md bg-[#1e1410]/90 text-[#fef7e6] font-display text-[11px] whitespace-nowrap border border-[#f5b324]/40 pointer-events-none"
                  [class.opacity-100]="selected"
                  [class.opacity-0]="!selected"
                  [class.group-hover:opacity-100]="true"
                >
                  {{ m.id }}. {{ m.name }}
                </span>
              </button>
            }
          </div>
        </div>

        <!-- Stage Details Side Panel -->
        @if (selectedMap(); as m) {
          <aside class="lg:w-[360px] shrink-0 bg-[#fbf3df] text-[#2b1d14] border-t-[3px] lg:border-t-0 lg:border-l-[3px] border-[#1e1410] p-5 flex flex-col gap-3.5 overflow-y-auto comic-scroll">
            <div>
              <div class="text-xs font-bold text-[#9a3412] flex flex-wrap items-center gap-1.5">
                <span>Mapa {{ m.id }} z {{ maps.length }}</span>
                @if (m.islandName) {
                  <span>·</span>
                  <span class="text-[#0f766e]">{{ m.islandName }}</span>
                }
                <span>·</span>
                <span>{{ isCompleted(m.id) ? 'Dokončeno' : isUnlocked(m) ? 'Odemčeno' : 'Zamčeno' }}</span>
              </div>
              <h2 class="font-display font-bold text-2xl text-[#2b1d14] leading-tight mt-0.5">
                {{ m.name }}
              </h2>
              @if (m.isBonusIsland) {
                <p class="text-xs font-bold text-[#0f766e] mt-0.5">
                  Bonusový ostrov — můžeš vyrazit hned!
                </p>
              }
              <p class="text-sm font-semibold text-[#5b3822] mt-1">
                {{ m.subtitle }}
              </p>
              @let preview = biomePreview(m.biome);
              <div class="mt-2.5 h-10 rounded-xl border-2 border-[#1e1410] overflow-hidden relative flex items-end px-2.5 pb-1"
                [style.background]="preview.bg">
                <span class="font-display text-[11px] font-bold text-white text-ink-shadow-sm">
                  Pozadí: {{ preview.label }}
                </span>
              </div>
            </div>

            <div class="space-y-2 text-sm border-y-2 border-[#1e1410]/15 py-3">
              <div>
                <span class="font-bold text-[#6e452b]">Nepřátelé: </span>
                <span class="font-semibold">{{ m.enemiesLabel }}</span>
              </div>
              <div>
                <span class="font-bold text-[#6e452b]">Boss: </span>
                <span class="font-bold text-[#b91c1c]">{{ m.bossName }}</span>
              </div>
              <div>
                <span class="font-bold text-[#6e452b]">Zvláštnost: </span>
                <span class="font-semibold">{{ m.specialMechanic }}</span>
              </div>
            </div>

            <!-- Rewards on map -->
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs font-bold bg-[#e8d5ad] rounded-xl px-3 py-2 border-2 border-[#1e1410]">
                <span>Odměna za výhru</span>
                <span class="text-[#92400e] tabular-nums">+{{ m.goldReward }} zlata · +{{ m.xpReward }} XP</span>
              </div>

              @if (petForMap(m); as pet) {
                <div class="flex items-center justify-between text-xs font-bold bg-[#dcfce7] rounded-xl px-3 py-2 border-2 border-[#1e1410] text-[#166534]">
                  <span>Mazlíček: {{ pet.name }}</span>
                  <span>{{ save.state().unlockedPets.includes(pet.id) ? 'Máš!' : 'V kleci' }}</span>
                </div>
              }

              @if (relicForMap(m); as relic) {
                <div class="flex items-center justify-between text-xs font-bold bg-[#fef3c7] rounded-xl px-3 py-2 border-2 border-[#1e1410] text-[#92400e]">
                  <span>Tajný předmět: {{ relic.name }}</span>
                  <span>{{ save.state().unlockedRelics.includes(relic.id) ? 'Máš!' : 'Najdi!' }}</span>
                </div>
              }

              @if (m.isArena && save.state().arenaBestWave > 0) {
                <div class="text-xs font-bold bg-[#fce7f3] rounded-xl px-3 py-2 border-2 border-[#1e1410] text-[#9d174d] tabular-nums">
                  Tvůj rekord v Aréně: Vlna {{ save.state().arenaBestWave }} · Skóre {{ save.state().arenaBestScore }}
                </div>
              }
            </div>

            <div class="mt-auto pt-2 space-y-2">
              <button
                type="button"
                data-gp-primary
                (click)="playMap(m)"
                [disabled]="!isUnlocked(m)"
                class="comic-btn w-full py-3.5 rounded-2xl bg-[#e54337] text-white font-display font-bold text-lg flex items-center justify-center gap-2"
              >
                <mat-icon>{{ isUnlocked(m) ? 'sports_kabaddi' : 'lock' }}</mat-icon>
                {{ isUnlocked(m) ? (m.isArena ? 'Vstoupit do arény' : 'Vyrazit do boje!') : 'Dokonči předchozí mapu' }}
              </button>
              @if (m.id === 1 && !save.state().seenIntro) {
                <button
                  type="button"
                  (click)="replayIntro.emit()"
                  class="comic-btn w-full py-2 rounded-xl bg-[#e8d5ad] text-[#2b1d14] font-display text-xs"
                >
                  Přehrát úvodní příběh
                </button>
              }
            </div>
          </aside>
        }
      </div>
    </div>
  `,
})
export class WorldMap {
  readonly save = inject(SaveStore);
  private readonly audio = inject(GameAudio);

  readonly startMap = output<MapDef>();
  readonly openArmory = output<void>();
  readonly back = output<void>();
  readonly replayIntro = output<void>();

  readonly maps = MAPS;
  readonly selectedMapId = signal<number>(Math.min(11, this.save.state().unlockedMaps));
  readonly routeSegments = this.buildRoutes();

  readonly selectedMap = computed(() => MAPS.find((m) => m.id === this.selectedMapId()) ?? MAPS[0]);

  private buildRoutes(): { id: string; x1: number; y1: number; x2: number; y2: number; bonus: boolean }[] {
    const byId = new Map(MAPS.map((m) => [m.id, m]));
    const pairs: [number, number, boolean][] = [
      // Hlavní kampaň napříč ostrovy
      [1, 2, false],
      [2, 3, false],
      [1, 4, false],
      [4, 5, false],
      [5, 7, false],
      [7, 8, false],
      [8, 9, false],
      [9, 10, false],
      [10, 11, false],
      // Námořní trasy k Aréně a bonusovým ostrovům
      [2, 12, true],
      [12, 13, true],
      [13, 6, true],
      [5, 14, true],
      [14, 8, true],
      [7, 15, true],
      [15, 16, true],
      [16, 11, true],
      [6, 17, true],
      [9, 17, true],
    ];
    return pairs.flatMap(([aId, bId, bonus]) => {
      const a = byId.get(aId);
      const b = byId.get(bId);
      if (!a || !b) return [];
      return [{ id: `${aId}-${bId}`, x1: a.mapX, y1: a.mapY, x2: b.mapX, y2: b.mapY, bonus }];
    });
  }

  isUnlocked(m: MapDef): boolean {
    // Allow Arena (12) and all bonus islands immediately so players can sail everywhere!
    if (m.id === 12 || m.isBonusIsland) return true;
    return m.id <= this.save.state().unlockedMaps;
  }

  isCompleted(mapId: number): boolean {
    return this.save.state().completedMaps.includes(mapId);
  }

  selectMap(m: MapDef): void {
    this.audio.playClick();
    this.selectedMapId.set(m.id);
  }

  playMap(m: MapDef): void {
    if (!this.isUnlocked(m)) return;
    this.audio.playClick();
    this.startMap.emit(m);
  }

  petForMap(m: MapDef) {
    return m.petUnlock ? PET_MAP[m.petUnlock] : null;
  }

  relicForMap(m: MapDef) {
    return m.relicUnlock ? RELIC_MAP[m.relicUnlock] : null;
  }

  biomePreview(biome: MapDef['biome']): { bg: string; label: string } {
    switch (biome) {
      case 'castle':
        return { bg: 'linear-gradient(180deg,#6ec6f5 0%,#fef1c4 56%,#89c053 57%,#d5b787 100%)', label: 'Hradní nádvoří a duha' };
      case 'carrot_fields':
        return { bg: 'linear-gradient(180deg,#56b9f0 0%,#ffe79e 56%,#8abf49 57%,#c48f55 100%)', label: 'Slunečné záhony a mlýny' };
      case 'forest':
        return { bg: 'linear-gradient(180deg,#4e8a7e 0%,#c6e5b1 56%,#2d5c45 57%,#5a6b3d 100%)', label: 'Hustý les a listí' };
      case 'swamp':
        return { bg: 'linear-gradient(180deg,#3c2e54 0%,#8b79a8 56%,#4f6142 57%,#313a2a 100%)', label: 'Noční bažina a světlušky' };
      case 'graveyard':
        return { bg: 'linear-gradient(180deg,#1f2544 0%,#536285 56%,#47525e 57%,#3e464d 100%)', label: 'Úplněk, mlha a hroby' };
      case 'pirate_bay':
        return { bg: 'linear-gradient(180deg,#3b82c4 0%,#bae6fd 44%,#0284c7 45%,#a86b3a 68%)', label: 'Mořské vlny a paluba' };
      case 'ice_mountain':
        return { bg: 'linear-gradient(180deg,#38bdf8 0%,#34d399 36%,#e0f2fe 58%,#8dc4e8 100%)', label: 'Polární záře a sníh' };
      case 'factory':
        return { bg: 'linear-gradient(180deg,#4d3a2c 0%,#b57b4a 55%,#475569 56%,#334155 100%)', label: 'Továrna, pára a pásy' };
      case 'desert':
        return { bg: 'linear-gradient(180deg,#9c2d1f 0%,#f5a142 56%,#d47e3d 57%,#87461d 100%)', label: 'Západ slunce a kaňony' };
      case 'lava_hell':
        return { bg: 'linear-gradient(180deg,#360d0d 0%,#991b1b 54%,#442b29 55%,#f97316 100%)', label: 'Sopky a řeky lávy' };
      case 'dark_castle':
        return { bg: 'linear-gradient(180deg,#1c0f17 0%,#dc2626 48%,#7c1d2c 56%,#332227 100%)', label: 'Rudý měsíc a trůnní sál' };
      case 'arena':
        return { bg: 'linear-gradient(180deg,#4ea1d9 0%,#ffe6aa 52%,#c49d68 53%,#cfa76b 100%)', label: 'Koloseum a konfety' };
      case 'coral':
        return { bg: 'linear-gradient(180deg,#06b6d4 0%,#fef08a 48%,#2dd4bf 52%,#eab308 100%)', label: 'Palmy, korály a tyrkysová laguna' };
      case 'mushroom':
        return { bg: 'linear-gradient(180deg,#3b0764 0%,#c084fc 54%,#a855f7 56%,#3b0764 100%)', label: 'Obří muchomůrky a spory' };
      case 'crystal_cave':
        return { bg: 'linear-gradient(180deg,#0c4a6e 0%,#22d3ee 50%,#67e8f9 55%,#083344 100%)', label: 'Třpytivé krystaly a led' };
      case 'sky_clouds':
        return { bg: 'linear-gradient(180deg,#2563eb 0%,#dbeafe 54%,#ffffff 58%,#bae6fd 100%)', label: 'Zlatý hrad nad oblaky' };
      case 'candy':
        return { bg: 'linear-gradient(180deg,#f472b6 0%,#fef3c7 52%,#fbcfe8 56%,#fde68a 100%)', label: 'Duha, lízátka a posypky' };
    }
  }
}
