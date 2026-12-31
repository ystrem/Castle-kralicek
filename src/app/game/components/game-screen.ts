import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GameAudio } from '../audio';
import { GameEngine, StageFinishEvent } from '../engine';
import { HudSnapshot, MapDef, PlayerSlotConfig, SaveData } from '../models';
import { SaveStore } from '../save';

@Component({
  selector: 'app-game-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="relative w-full h-screen bg-[#1b1411] flex items-center justify-center overflow-hidden">
      <!-- Live 2D Beat 'em up Canvas -->
      <canvas
        #gameCanvas
        class="w-full h-full object-contain block"
        width="1280"
        height="720"
      ></canvas>

      @if (hud(); as h) {
        <!-- Top HUD Bar (unobtrusive, comic styled) -->
        <div class="pointer-events-none absolute top-0 left-0 right-0 p-3 flex items-start justify-between gap-3">
          <!-- Player Portraits & HP/MP Bars -->
          <div class="flex flex-wrap gap-2 max-w-[66%]">
            @for (pl of h.players; track pl.slot) {
              <div
                class="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#241914]/90 comic-border-sm min-w-[162px]"
                [class.opacity-55]="!pl.alive"
              >
                <div
                  class="w-9 h-9 rounded-lg border-2 border-[#1e1410] flex items-center justify-center font-display font-bold text-sm text-white shrink-0 relative"
                  [style.backgroundColor]="pl.color"
                >
                  {{ controlTag(pl.control) }}
                  @if (pl.buffTimer > 0) {
                    <span class="absolute -top-2 -right-2 text-[10px] px-1 rounded bg-[#f5b324] text-[#1e1410] border border-[#1e1410] font-bold">💪</span>
                  }
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between text-[11px] font-bold text-[#fef7e6] leading-none mb-1">
                    <span class="truncate">{{ pl.name }}</span>
                    <span class="tabular-nums text-[#facc15] ml-1">Úr.{{ pl.level }}</span>
                  </div>
                  <!-- HP -->
                  <div class="w-full h-2.5 bg-[#120c0a] rounded-full overflow-hidden border border-[#1e1410] mb-1">
                    <div
                      class="h-full transition-all duration-150"
                      [style.width.%]="(pl.hp / pl.maxHp) * 100"
                      [style.backgroundColor]="pl.hp / pl.maxHp > 0.35 ? '#22c55e' : '#ef4444'"
                    ></div>
                  </div>
                  <!-- MP -->
                  <div class="w-full h-1.5 bg-[#120c0a] rounded-full overflow-hidden border border-[#1e1410]">
                    <div
                      class="h-full bg-[#38bdf8] transition-all duration-150"
                      [style.width.%]="(pl.mp / pl.maxMp) * 100"
                    ></div>
                  </div>
                </div>
                @if (pl.combo >= 3) {
                  <div class="text-right pl-1">
                    <div class="font-display font-bold text-base text-[#facc15] leading-none text-ink-shadow-sm tabular-nums">
                      {{ pl.combo }}×
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Stage Info + Action Buttons -->
          <div class="flex items-center gap-2 pointer-events-auto shrink-0">
            <div class="px-3 py-1.5 rounded-xl bg-[#241914]/90 comic-border-sm text-right hidden sm:block">
              <div class="font-display text-xs text-[#facc15] leading-tight">
                {{ h.mapId }}. {{ h.mapName }}
              </div>
              <div class="text-[11px] text-[#f5e7c9] font-bold tabular-nums">
                @if (h.isArena) {
                  Vlna {{ h.wave }} · Skóre {{ h.score }}
                } @else {
                  Vlna {{ h.wave }}/{{ h.totalWaves }} · Zlato {{ h.goldEarned }}
                }
              </div>
            </div>

            @if (h.carrotStock > 0) {
              <button
                type="button"
                (click)="eatCarrot()"
                class="comic-btn px-2.5 py-2 rounded-xl bg-[#f26c1d] text-white font-display text-xs flex items-center gap-1 whitespace-nowrap"
                title="Sníst mrkev na vyléčení"
              >
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">eco</mat-icon>
                <span class="tabular-nums">{{ h.carrotStock }}</span>
              </button>
            }

            @if (hasHorn()) {
              <button
                type="button"
                (click)="useHorn()"
                [disabled]="h.hornCooldown > 0"
                class="comic-btn px-2.5 py-2 rounded-xl bg-[#38bdf8] text-[#1e1410] font-display text-xs flex items-center gap-1 whitespace-nowrap"
                title="Kouzelný roh (klávesa R)"
              >
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">campaign</mat-icon>
                <span class="tabular-nums">{{ h.hornCooldown > 0 ? h.hornCooldown + 's' : 'Roh' }}</span>
              </button>
            }

            <button
              type="button"
              (click)="toggleMute()"
              class="comic-btn p-2 rounded-xl bg-[#4b2d1a] text-[#fef7e6] flex items-center justify-center"
              aria-label="Zvuk"
              title="Zvuk"
            >
              <mat-icon class="!text-[20px] !w-[20px] !h-[20px]">
                {{ save.state().muted ? 'volume_off' : 'volume_up' }}
              </mat-icon>
            </button>

            <button
              type="button"
              (click)="restart()"
              class="comic-btn p-2 rounded-xl bg-[#e54337] text-white flex items-center justify-center"
              aria-label="Restart hry"
              title="Restart hry"
            >
              <mat-icon class="!text-[20px] !w-[20px] !h-[20px]">replay</mat-icon>
            </button>

            <button
              type="button"
              (click)="togglePause()"
              class="comic-btn p-2 rounded-xl bg-[#f5b324] text-[#1e1410] flex items-center justify-center"
              aria-label="Pauza"
              title="Pauza"
            >
              <mat-icon class="!text-[20px] !w-[20px] !h-[20px]">pause</mat-icon>
            </button>
          </div>
        </div>

        <!-- Boss Health Bar -->
        @if (h.boss; as b) {
          <div class="pointer-events-none absolute bottom-16 sm:bottom-5 left-1/2 -translate-x-1/2 w-[min(560px,88vw)]">
            <div class="flex items-center justify-between mb-1 px-1">
              <span class="font-display font-bold text-sm sm:text-base text-[#fef7e6] text-ink-shadow-sm">
                {{ b.name }} @if (b.phase === 2) { · ROZZUŘENÝ! }
              </span>
              <span class="font-display text-xs text-[#facc15] text-ink-shadow-sm tabular-nums">
                {{ b.hp }} / {{ b.maxHp }}
              </span>
            </div>
            <div class="w-full h-5 rounded-full bg-[#241310] comic-border-sm overflow-hidden p-0.5">
              <div
                class="h-full rounded-full transition-all duration-150"
                [class]="b.phase === 2 ? 'bg-gradient-to-r from-[#dc2626] via-[#f97316] to-[#facc15]' : 'bg-gradient-to-r from-[#991b1b] to-[#ef4444]'"
                [style.width.%]="(b.hp / b.maxHp) * 100"
              ></div>
            </div>
          </div>
        }

        <!-- Center Stage Banner -->
        @if (h.bannerText) {
          <div class="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 px-6 py-2">
            <div class="font-display font-bold text-3xl sm:text-4xl text-[#facc15] text-ink-shadow tracking-wide text-center whitespace-nowrap">
              {{ h.bannerText }}
            </div>
          </div>
        }

        <!-- Go Arrow Indicator -->
        @if (h.goArrow) {
          <div class="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 animate-bounce">
            <div class="comic-border rounded-2xl bg-[#f5b324] text-[#1e1410] px-4 py-2 font-display font-bold text-xl flex items-center gap-1">
              VPŘED
              <mat-icon>arrow_forward</mat-icon>
            </div>
          </div>
        }

        <!-- Interaction Prompt -->
        @if (h.interactHint) {
          <div class="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2">
            <div class="comic-border-sm rounded-xl bg-[#fbf3df] text-[#1e1410] px-4 py-1.5 font-display font-semibold text-sm whitespace-nowrap">
              {{ h.interactHint }}
            </div>
          </div>
        }

        <!-- Desktop Compact Controls Strip -->
        <div class="pointer-events-none hidden md:flex items-center gap-2.5 absolute bottom-2 left-3 text-[11px] font-bold text-[#fef7e6]/85 bg-[#1b1411]/75 px-3 py-1 rounded-lg">
          <span>Pohyb: WASD / Páčka</span>
          <span>·</span>
          <span>Útok: J / A</span>
          <span>·</span>
          <span>Silný: K / X</span>
          <span>·</span>
          <span>Magie: L / Y</span>
          <span>·</span>
          <span>Skok: Mez. / B</span>
          <span>·</span>
          <span>Štít: U / LB</span>
          <span>·</span>
          <span>Akce: E / RB</span>
          @if (h.gamepadsConnected > 0) {
            <span>·</span>
            <span class="text-[#4ade80] flex items-center gap-0.5">
              <mat-icon class="!text-[14px] !w-[14px] !h-[14px]">sports_esports</mat-icon>
              {{ h.gamepadsConnected }}
            </span>
          }
        </div>

        <!-- Mobile / Tablet Touch Controls -->
        <div class="md:hidden absolute bottom-3 left-3 right-3 flex items-end justify-between pointer-events-none">
          <!-- D-Pad -->
          <div class="grid grid-cols-3 gap-1 pointer-events-auto">
            <div></div>
            <button
              type="button"
              class="w-11 h-11 rounded-xl bg-[#241914]/80 border-2 border-[#fef7e6]/60 text-white flex items-center justify-center active:bg-[#f5b324]"
              (pointerdown)="setDir(0, -1)"
              (pointerup)="setDir(0, 0)"
              (pointerleave)="setDir(0, 0)"
            >
              <mat-icon>keyboard_arrow_up</mat-icon>
            </button>
            <div></div>
            <button
              type="button"
              class="w-11 h-11 rounded-xl bg-[#241914]/80 border-2 border-[#fef7e6]/60 text-white flex items-center justify-center active:bg-[#f5b324]"
              (pointerdown)="setDir(-1, 0)"
              (pointerup)="setDir(0, 0)"
              (pointerleave)="setDir(0, 0)"
            >
              <mat-icon>keyboard_arrow_left</mat-icon>
            </button>
            <button
              type="button"
              class="w-11 h-11 rounded-xl bg-[#241914]/80 border-2 border-[#fef7e6]/60 text-white flex items-center justify-center active:bg-[#f5b324]"
              (pointerdown)="setDir(0, 1)"
              (pointerup)="setDir(0, 0)"
              (pointerleave)="setDir(0, 0)"
            >
              <mat-icon>keyboard_arrow_down</mat-icon>
            </button>
            <button
              type="button"
              class="w-11 h-11 rounded-xl bg-[#241914]/80 border-2 border-[#fef7e6]/60 text-white flex items-center justify-center active:bg-[#f5b324]"
              (pointerdown)="setDir(1, 0)"
              (pointerup)="setDir(0, 0)"
              (pointerleave)="setDir(0, 0)"
            >
              <mat-icon>keyboard_arrow_right</mat-icon>
            </button>
          </div>
          <!-- Action Buttons -->
          <div class="grid grid-cols-3 gap-1.5 pointer-events-auto">
            <button
              type="button"
              class="w-12 h-12 rounded-full bg-[#38bdf8] border-2 border-[#1e1410] text-[#1e1410] font-display font-bold text-xs"
              (pointerdown)="tap('magic')"
            >Mag</button>
            <button
              type="button"
              class="w-12 h-12 rounded-full bg-[#f5b324] border-2 border-[#1e1410] text-[#1e1410] font-display font-bold text-xs"
              (pointerdown)="tap('heavy')"
            >Sil</button>
            <button
              type="button"
              class="w-12 h-12 rounded-full bg-[#e54337] border-2 border-[#1e1410] text-white font-display font-bold text-xs"
              (pointerdown)="tap('attack')"
            >Útok</button>
            <button
              type="button"
              class="w-12 h-12 rounded-full bg-[#4b2d1a] border-2 border-[#1e1410] text-[#fef7e6] font-display font-bold text-xs"
              (pointerdown)="tap('interact')"
            >Akce</button>
            <button
              type="button"
              class="w-12 h-12 rounded-full bg-[#64748b] border-2 border-[#1e1410] text-white font-display font-bold text-xs"
              (pointerdown)="setBlock(true)"
              (pointerup)="setBlock(false)"
              (pointerleave)="setBlock(false)"
            >Štít</button>
            <button
              type="button"
              class="w-12 h-12 rounded-full bg-[#22c55e] border-2 border-[#1e1410] text-[#1e1410] font-display font-bold text-xs"
              (pointerdown)="tap('jump')"
            >Skok</button>
          </div>
        </div>

        <!-- Pause Modal -->
        @if (h.status === 'paused') {
          <div class="absolute inset-0 bg-black/55 flex items-center justify-center p-4 z-30">
            <div class="parchment-panel rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
              <h2 class="font-display font-bold text-3xl text-[#2b1d14]">Pauza</h2>
              <p class="text-sm font-semibold text-[#5b3822]">
                {{ h.mapId }}. {{ h.mapName }}
              </p>
              <div class="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  data-gp-resume
                  data-gp-primary
                  (click)="togglePause()"
                  class="comic-btn w-full py-3 rounded-2xl bg-[#22c55e] text-[#1e1410] font-display font-bold text-lg flex items-center justify-center gap-2"
                >
                  <mat-icon>play_arrow</mat-icon>
                  Pokračovat
                </button>
                <button
                  type="button"
                  (click)="restart()"
                  class="comic-btn w-full py-2.5 rounded-2xl bg-[#f5b324] text-[#1e1410] font-display font-bold text-base flex items-center justify-center gap-2"
                >
                  <mat-icon>replay</mat-icon>
                  Restartovat mapu
                </button>
                <button
                  type="button"
                  (click)="exitToMap.emit(false)"
                  class="comic-btn w-full py-2.5 rounded-2xl bg-[#6e452b] text-[#fef7e6] font-display font-bold text-base flex items-center justify-center gap-2"
                >
                  <mat-icon>map</mat-icon>
                  Zpět na mapu světa
                </button>
                <button
                  type="button"
                  (click)="quitGame()"
                  class="comic-btn w-full py-2.5 rounded-2xl bg-[#b91c1c] text-white font-display font-bold text-base flex items-center justify-center gap-2"
                >
                  <mat-icon>logout</mat-icon>
                  Ukončit hru
                </button>
              </div>
            </div>
          </div>
        }

        <!-- Victory / Defeat Modal -->
        @if (h.status === 'victory' || h.status === 'defeat') {
          <div class="absolute inset-0 bg-black/65 flex items-center justify-center p-4 z-30">
            <div class="parchment-panel rounded-3xl p-6 max-w-md w-full text-center space-y-4">
              <h2
                class="font-display font-bold text-3xl sm:text-4xl"
                [class]="h.status === 'victory' ? 'text-[#15803d]' : 'text-[#b91c1c]'"
              >
                {{ h.status === 'victory' ? 'VÍTĚZSTVÍ!' : 'PORÁŽKA!' }}
              </h2>
              <p class="text-sm font-bold text-[#5b3822]">
                {{ h.mapId }}. {{ h.mapName }}
              </p>

              <div class="grid grid-cols-3 gap-2 text-center bg-[#e8d5ad] p-3 rounded-2xl border-2 border-[#1e1410]">
                <div>
                  <div class="text-[11px] font-bold text-[#6e452b]">Zlato</div>
                  <div class="font-display font-bold text-xl text-[#b45309] tabular-nums">+{{ h.goldEarned }}</div>
                </div>
                <div>
                  <div class="text-[11px] font-bold text-[#6e452b]">Poraženo</div>
                  <div class="font-display font-bold text-xl text-[#2b1d14] tabular-nums">{{ h.defeated }}</div>
                </div>
                <div>
                  <div class="text-[11px] font-bold text-[#6e452b]">{{ h.isArena ? 'Vlna' : 'Skóre' }}</div>
                  <div class="font-display font-bold text-xl text-[#2b1d14] tabular-nums">{{ h.isArena ? h.wave : h.score }}</div>
                </div>
              </div>

              @if (h.levelUps.length > 0) {
                <div class="bg-[#fef3c7] border-2 border-[#1e1410] rounded-xl p-2.5 text-xs font-bold text-[#92400e] space-y-0.5">
                  @for (lu of h.levelUps; track lu) {
                    <div>{{ lu }}</div>
                  }
                </div>
              }

              @if (h.newUnlocks.length > 0) {
                <div class="bg-[#dcfce7] border-2 border-[#1e1410] rounded-xl p-2.5 text-xs font-bold text-[#166534] space-y-0.5">
                  @for (u of h.newUnlocks; track u) {
                    <div>{{ u }}</div>
                  }
                </div>
              }

              <div class="flex flex-col sm:flex-row gap-2.5 pt-2">
                @if (h.status === 'victory' && h.mapId === 11) {
                  <button
                    type="button"
                    data-gp-primary
                    (click)="showEnding.emit()"
                    class="comic-btn flex-1 py-3 rounded-2xl bg-[#ec6ea8] text-[#1e1410] font-display font-bold text-base flex items-center justify-center gap-1.5"
                  >
                    <mat-icon>auto_awesome</mat-icon>
                    Zobrazit závěr
                  </button>
                } @else {
                  <button
                    type="button"
                    data-gp-primary
                    (click)="restart()"
                    class="comic-btn flex-1 py-3 rounded-2xl bg-[#f5b324] text-[#1e1410] font-display font-bold text-base flex items-center justify-center gap-1.5"
                  >
                    <mat-icon>replay</mat-icon>
                    Hrát znovu
                  </button>
                }
                <button
                  type="button"
                  (click)="exitToMap.emit(h.status === 'victory')"
                  class="comic-btn flex-1 py-3 rounded-2xl bg-[#22c55e] text-[#1e1410] font-display font-bold text-base flex items-center justify-center gap-1.5"
                >
                  <mat-icon>map</mat-icon>
                  Mapa světa
                </button>
              </div>
              <button
                type="button"
                (click)="quitGame()"
                class="comic-btn w-full py-2 rounded-xl bg-[#4b2d1a] text-[#fef7e6] font-display font-semibold text-sm flex items-center justify-center gap-1.5"
              >
                <mat-icon class="!text-[17px] !w-[17px] !h-[17px]">logout</mat-icon>
                Ukončit hru (hlavní menu)
              </button>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class GameScreen implements AfterViewInit, OnDestroy {
  @ViewChild('gameCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  readonly map = input.required<MapDef>();
  readonly slots = input.required<PlayerSlotConfig[]>();
  readonly exitToMap = output<boolean>();
  readonly exitToTitle = output<void>();
  readonly showEnding = output<void>();
  readonly menuOpenChange = output<boolean>();

  readonly save = inject(SaveStore);
  private readonly audio = inject(GameAudio);

  readonly hud = signal<HudSnapshot | null>(null);
  private engine: GameEngine | null = null;
  private lastMenuOpen = false;

  hasHorn(): boolean {
    return (this.hud()?.relics ?? []).includes('horn');
  }

  controlTag(ctrl: HudSnapshot['players'][number]['control']): string {
    if (ctrl === 'p1') return 'H1';
    if (ctrl === 'p2') return 'H2';
    if (ctrl === 'pad1') return 'O1';
    if (ctrl === 'pad2') return 'O2';
    if (ctrl === 'pad3') return 'O3';
    if (ctrl === 'pad4') return 'O4';
    return 'AI';
  }

  ngAfterViewInit(): void {
    this.engine = new GameEngine(
      (snap) => {
        this.hud.set(snap);
        const menuOpen = snap.status !== 'playing';
        if (menuOpen !== this.lastMenuOpen) {
          this.lastMenuOpen = menuOpen;
          this.menuOpenChange.emit(menuOpen);
        }
      },
      (evt) => this.onStageFinish(evt),
    );
    this.engine.attach(this.canvasRef.nativeElement);
    this.engine.start(this.map(), this.slots(), this.save.state(), this.audio);
  }

  ngOnDestroy(): void {
    this.engine?.detach();
    this.engine = null;
    this.menuOpenChange.emit(false);
  }

  private onStageFinish(evt: StageFinishEvent): void {
    const res = this.save.applyStageResult({
      mapId: evt.mapId,
      victory: evt.victory,
      goldEarned: evt.goldEarned,
      xpByHero: evt.xpByHero,
      defeated: evt.defeated,
      arenaWave: evt.arenaWave,
      arenaScore: evt.arenaScore,
      petsFound: evt.petsFound,
      relicsFound: evt.relicsFound,
      weaponsFound: evt.weaponsFound,
    });
    this.engine?.setEndMeta(res.newUnlocks, res.levelUps);
  }

  togglePause(): void {
    this.audio.playClick();
    this.engine?.togglePause();
  }

  quitGame(): void {
    this.audio.playClick();
    this.engine?.stop();
    this.exitToTitle.emit();
  }

  toggleMute(): void {
    this.save.toggleMute();
    if (!this.save.state().muted) {
      this.audio.startMusic(this.map().id >= 9 || !!this.map().isArena);
    } else {
      this.audio.stopMusic();
    }
  }

  eatCarrot(): void {
    this.engine?.eatStockCarrot();
  }

  useHorn(): void {
    this.engine?.useHornManual();
  }

  restart(): void {
    this.audio.playClick();
    const curSave: SaveData = this.save.state();
    this.engine?.start(this.map(), this.slots(), curSave, this.audio);
  }

  setDir(dx: number, dz: number): void {
    this.engine?.setTouchInput({ dx, dz });
  }

  setBlock(block: boolean): void {
    this.engine?.setTouchInput({ block });
  }

  tap(btn: 'attack' | 'heavy' | 'magic' | 'jump' | 'interact'): void {
    this.audio.unlock();
    this.engine?.setTouchInput({ [btn]: true });
  }
}
