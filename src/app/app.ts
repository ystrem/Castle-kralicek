import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GameAudio } from './game/audio';
import { ArmoryScreen } from './game/components/armory-screen';
import { GameScreen } from './game/components/game-screen';
import { WorldMap } from './game/components/world-map';
import { ENDING_SLIDES, HEROES, HERO_MAP, INTRO_SLIDES, MAPS } from './game/data';
import { GamepadNav } from './game/gamepad-nav';
import { CutsceneSlide, HeroId, MapDef, PlayerControl, PlayerSlotConfig, ScreenMode } from './game/models';
import { SaveStore } from './game/save';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, WorldMap, ArmoryScreen, GameScreen],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly save = inject(SaveStore);
  private readonly audio = inject(GameAudio);
  private readonly gamepadNav = inject(GamepadNav);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  readonly screen = signal<ScreenMode>('TITLE');
  readonly heroes = HEROES;

  // Co-op lobby slots (1–4 players: keyboard, up to 4 gamepads, or AI bunny allies!)
  readonly slots = signal<PlayerSlotConfig[]>([
    { slotIndex: 0, control: 'p1', heroId: 'red' },
    { slotIndex: 1, control: 'off', heroId: 'red' },
    { slotIndex: 2, control: 'off', heroId: 'red' },
    { slotIndex: 3, control: 'off', heroId: 'red' },
  ]);

  readonly activeMap = signal<MapDef>(MAPS[0]);
  readonly cutsceneSlides = signal<CutsceneSlide[]>(INTRO_SLIDES);
  readonly cutsceneIndex = signal(0);
  readonly cutsceneNext = signal<ScreenMode>('WORLD_MAP');
  readonly carrotClicks = signal(0);
  readonly toast = signal<string | null>(null);
  readonly confirmRestart = signal(false);
  readonly connectedPads = signal(0);
  readonly gameMenuOpen = signal(false);

  constructor() {
    if (this.isBrowser) {
      this.gamepadNav.start({
        isGameplayActive: () => this.screen() === 'PLAYING' && !this.gameMenuOpen(),
        onMoveSound: () => this.audio.playClick(),
        onConfirmSound: () => this.audio.unlock(),
        onBack: () => this.handleGamepadBack(),
        onStart: () => this.handleGamepadStart(),
        onSecondary: () => this.handleGamepadSecondary(),
      });
      const refreshPads = () => {
        try {
          const pads = navigator.getGamepads?.();
          const count = pads ? Array.from(pads).filter((g) => !!g && g.connected).length : 0;
          this.connectedPads.set(count);
        } catch {
          this.connectedPads.set(0);
        }
      };
      const onConnect = () => {
        refreshPads();
        this.showToast('Gamepad připojen!');
      };
      const onDisconnect = () => {
        refreshPads();
        this.showToast('Gamepad odpojen');
      };
      refreshPads();
      window.addEventListener('gamepadconnected', onConnect);
      window.addEventListener('gamepaddisconnected', onDisconnect);
      this.destroyRef.onDestroy(() => {
        this.gamepadNav.stop();
        window.removeEventListener('gamepadconnected', onConnect);
        window.removeEventListener('gamepaddisconnected', onDisconnect);
      });
    }
  }

  heroById(id: HeroId) {
    return HERO_MAP[id];
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 3200);
  }

  // Secret Easter Egg on Title Screen: tap the Golden Carrot 3x to unlock Růžový králíček!
  tapSecretCarrot(): void {
    this.audio.unlock();
    if (this.save.state().unlockedHeroes.includes('pink')) {
      this.audio.playMagic('rainbow');
      return;
    }
    const next = this.carrotClicks() + 1;
    this.carrotClicks.set(next);
    this.audio.playCarrot();
    if (next >= 3) {
      this.save.unlockPinkHero(false);
      this.audio.playVictory();
      this.showToast('Tajná postava odemčena: Růžový králíček!');
    }
  }

  enterLobby(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.screen.set('HERO_SELECT');
  }

  quickPlay(): void {
    this.audio.unlock();
    this.audio.playClick();
    if (!this.save.state().seenIntro) {
      this.startCutscene(INTRO_SLIDES, 'WORLD_MAP');
      this.save.markIntroSeen();
    } else {
      this.screen.set('WORLD_MAP');
    }
  }

  openArmory(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.screen.set('ARMORY');
  }

  openWorldMap(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.screen.set('WORLD_MAP');
  }

  cycleSlotControl(slotIdx: number): void {
    this.audio.playClick();
    this.slots.update((list) =>
      list.map((s) => {
        if (s.slotIndex !== slotIdx) return s;
        const order: PlayerControl[] =
          slotIdx === 0
            ? ['p1', 'pad1']
            : slotIdx === 1
              ? ['ai', 'p2', 'pad2', 'off']
              : slotIdx === 2
                ? ['ai', 'pad3', 'off']
                : ['ai', 'pad4', 'off'];
        const curPos = order.indexOf(s.control);
        const nextControl = order[(curPos + 1) % order.length];
        const unlocked = this.save.state().unlockedHeroes;
        const safeHeroId = unlocked.includes(s.heroId) ? s.heroId : unlocked[0] ?? 'red';
        return { ...s, control: nextControl, heroId: safeHeroId };
      }),
    );
  }

  setSlotHero(slotIdx: number, heroId: HeroId): void {
    if (!this.save.state().unlockedHeroes.includes(heroId)) return;
    this.audio.playClick();
    this.slots.update((list) =>
      list.map((s) => (s.slotIndex === slotIdx ? { ...s, heroId } : s)),
    );
  }

  buyHero(heroId: HeroId): void {
    this.audio.unlock();
    if (this.save.buyHero(heroId)) {
      this.audio.playVictory();
      this.showToast(`Nový králíček odemčen: ${HERO_MAP[heroId].name}!`);
    }
  }

  buyPinkHero(): void {
    this.buyHero('pink');
  }

  startMap(map: MapDef): void {
    this.activeMap.set(map);
    this.screen.set('PLAYING');
  }

  startCutscene(slides: CutsceneSlide[], next: ScreenMode): void {
    this.cutsceneSlides.set(slides);
    this.cutsceneIndex.set(0);
    this.cutsceneNext.set(next);
    this.screen.set('CUTSCENE');
  }

  replayIntro(): void {
    this.startCutscene(INTRO_SLIDES, 'WORLD_MAP');
  }

  advanceCutscene(): void {
    this.audio.playClick();
    if (this.cutsceneIndex() + 1 < this.cutsceneSlides().length) {
      this.cutsceneIndex.update((i) => i + 1);
    } else {
      if (this.cutsceneSlides() === ENDING_SLIDES) {
        this.save.markEndingSeen();
      }
      this.screen.set(this.cutsceneNext());
    }
  }

  onExitGame(victory: boolean): void {
    if (victory && this.activeMap().id === 11 && !this.save.state().seenEnding) {
      this.startCutscene(ENDING_SLIDES, 'WORLD_MAP');
      return;
    }
    this.screen.set('WORLD_MAP');
  }

  onShowEnding(): void {
    this.startCutscene(ENDING_SLIDES, 'WORLD_MAP');
  }

  isEndingCutscene(): boolean {
    return this.cutsceneSlides() === ENDING_SLIDES;
  }

  quitToTitle(): void {
    this.audio.playClick();
    this.screen.set('TITLE');
  }

  toggleMute(): void {
    this.save.toggleMute();
  }

  requestRestart(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.confirmRestart.set(true);
  }

  cancelRestart(): void {
    this.audio.playClick();
    this.confirmRestart.set(false);
  }

  confirmResetGame(): void {
    this.audio.playClick();
    this.save.resetAll();
    this.slots.set([
      { slotIndex: 0, control: 'p1', heroId: 'red' },
      { slotIndex: 1, control: 'off', heroId: 'red' },
      { slotIndex: 2, control: 'off', heroId: 'red' },
      { slotIndex: 3, control: 'off', heroId: 'red' },
    ]);
    this.activeMap.set(MAPS[0]);
    this.carrotClicks.set(0);
    this.confirmRestart.set(false);
    this.screen.set('TITLE');
    this.showToast('Hra byla restartována od začátku!');
  }

  controlLabel(control: PlayerControl): string {
    if (control === 'p1') return 'Hráč 1 (WASD / O1)';
    if (control === 'p2') return 'Hráč 2 (Šipky / O2)';
    if (control === 'pad1') return 'Ovladač 1';
    if (control === 'pad2') return 'Ovladač 2';
    if (control === 'pad3') return 'Ovladač 3';
    if (control === 'pad4') return 'Ovladač 4';
    if (control === 'ai') return 'Spojenec (AI)';
    return 'Vypnuto';
  }

  controlBadgeClass(control: PlayerControl): string {
    if (control === 'p1' || control === 'pad1') return 'bg-[#e54337] text-white';
    if (control === 'p2' || control === 'pad2') return 'bg-[#2e95e8] text-white';
    if (control === 'pad3' || control === 'pad4') return 'bg-[#9333ea] text-white';
    if (control === 'ai') return 'bg-[#22c55e] text-[#1e1410]';
    return 'bg-[#6b7280] text-white';
  }

  private handleGamepadBack(): void {
    if (this.confirmRestart()) {
      this.cancelRestart();
      return;
    }
    const scr = this.screen();
    if (scr === 'PLAYING' && this.gameMenuOpen()) {
      const resumeBtn = document.querySelector<HTMLButtonElement>('[data-gp-resume]');
      if (resumeBtn) resumeBtn.click();
      return;
    }
    if (scr === 'HERO_SELECT') {
      this.quitToTitle();
    } else if (scr === 'WORLD_MAP') {
      this.audio.playClick();
      this.screen.set('HERO_SELECT');
    } else if (scr === 'ARMORY') {
      this.openWorldMap();
    } else if (scr === 'CUTSCENE') {
      this.advanceCutscene();
    }
  }

  private handleGamepadStart(): void {
    if (this.confirmRestart()) {
      this.confirmResetGame();
      return;
    }
    const scr = this.screen();
    if (scr === 'TITLE') {
      this.enterLobby();
    } else if (scr === 'HERO_SELECT') {
      this.quickPlay();
    } else if (scr === 'CUTSCENE') {
      this.advanceCutscene();
    } else if (scr === 'WORLD_MAP' || (scr === 'PLAYING' && this.gameMenuOpen() && !document.querySelector('[data-gp-resume]'))) {
      const primary = document.querySelector<HTMLButtonElement>('[data-gp-primary]:not(:disabled)');
      primary?.click();
    }
  }

  private handleGamepadSecondary(): void {
    if (this.confirmRestart()) return;
    const scr = this.screen();
    if (scr === 'HERO_SELECT' || scr === 'WORLD_MAP') {
      this.openArmory();
    }
  }
}
