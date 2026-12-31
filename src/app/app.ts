import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GameAudio } from './game/audio';
import { ArmoryScreen } from './game/components/armory-screen';
import { GameScreen } from './game/components/game-screen';
import { WorldMap } from './game/components/world-map';
import { ENDING_SLIDES, HEROES, HERO_MAP, INTRO_SLIDES, MAPS } from './game/data';
import { CutsceneSlide, HeroId, MapDef, PlayerSlotConfig, ScreenMode } from './game/models';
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

  readonly screen = signal<ScreenMode>('TITLE');
  readonly heroes = HEROES;

  // Co-op lobby slots (1–4 players: P1 + optional P2 keyboard/gamepad or AI bunny allies!)
  readonly slots = signal<PlayerSlotConfig[]>([
    { slotIndex: 0, control: 'p1', heroId: 'red' },
    { slotIndex: 1, control: 'ai', heroId: 'blue' },
    { slotIndex: 2, control: 'off', heroId: 'green' },
    { slotIndex: 3, control: 'off', heroId: 'yellow' },
  ]);

  readonly activeMap = signal<MapDef>(MAPS[0]);
  readonly cutsceneSlides = signal<CutsceneSlide[]>(INTRO_SLIDES);
  readonly cutsceneIndex = signal(0);
  readonly cutsceneNext = signal<ScreenMode>('WORLD_MAP');
  readonly carrotClicks = signal(0);
  readonly toast = signal<string | null>(null);
  readonly confirmRestart = signal(false);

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
    if (slotIdx === 0) return; // P1 always active
    this.audio.playClick();
    this.slots.update((list) =>
      list.map((s) => {
        if (s.slotIndex !== slotIdx) return s;
        const order: PlayerSlotConfig['control'][] =
          slotIdx === 1 ? ['ai', 'p2', 'off'] : ['ai', 'off'];
        const curPos = order.indexOf(s.control);
        const nextControl = order[(curPos + 1) % order.length];
        return { ...s, control: nextControl };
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

  buyPinkHero(): void {
    if (this.save.unlockPinkHero(true)) {
      this.audio.playVictory();
      this.showToast('Růžový králíček se přidal k partě!');
    }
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
      { slotIndex: 1, control: 'ai', heroId: 'blue' },
      { slotIndex: 2, control: 'off', heroId: 'green' },
      { slotIndex: 3, control: 'off', heroId: 'yellow' },
    ]);
    this.activeMap.set(MAPS[0]);
    this.carrotClicks.set(0);
    this.confirmRestart.set(false);
    this.screen.set('TITLE');
    this.showToast('Hra byla restartována od začátku!');
  }

  controlLabel(control: PlayerSlotConfig['control']): string {
    if (control === 'p1') return 'Hráč 1 (WASD)';
    if (control === 'p2') return 'Hráč 2 (Šipky)';
    if (control === 'ai') return 'Spojenec (AI)';
    return 'Vypnuto';
  }
}
