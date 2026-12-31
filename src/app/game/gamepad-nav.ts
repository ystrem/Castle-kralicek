import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

export interface GamepadNavHandlers {
  /** Return true when active combat is running (so gameplay owns gamepad input). */
  isGameplayActive: () => boolean;
  /** Called on B / Circle when in a menu or modal. */
  onBack: () => void;
  /** Called on Start / Options when in a menu (e.g. start game / advance cutscene / enter stage). */
  onStart: () => void;
  /** Called on X / Square when in a menu (optional shortcut, e.g. open Armory or launch selected island). */
  onSecondary?: () => void;
  /** Optional sound callback on focus move. */
  onMoveSound?: () => void;
  /** Optional sound callback on confirm. */
  onConfirmSound?: () => void;
}

const FOCUS_CLASS = 'gp-focused';
const INTERACTIVE_SELECTOR =
  'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), a[href], select:not(:disabled), input:not(:disabled)';

@Injectable({ providedIn: 'root' })
export class GamepadNav {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private handlers: GamepadNavHandlers | null = null;
  private rafId: number | null = null;
  private lastTs = 0;

  private prevButtons = new Map<number, boolean[]>();
  private lastDir: { x: number; y: number } = { x: 0, y: 0 };
  private repeatTimer = 0;
  private focusedEl: HTMLElement | null = null;
  private started = false;

  start(handlers: GamepadNavHandlers): void {
    this.handlers = handlers;
    if (!this.isBrowser || this.started) return;
    this.started = true;
    this.lastTs = performance.now();

    window.addEventListener('pointerdown', this.clearFocusOnPointer, { passive: true });
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    if (!this.isBrowser) return;
    this.started = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('pointerdown', this.clearFocusOnPointer);
    this.clearFocus();
  }

  clearFocus(): void {
    if (this.focusedEl) {
      this.focusedEl.classList.remove(FOCUS_CLASS);
      this.focusedEl = null;
    }
  }

  private clearFocusOnPointer = (): void => {
    this.clearFocus();
  };

  private tick = (ts: number): void => {
    const dt = Math.min(0.08, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    if (this.handlers && !this.handlers.isGameplayActive()) {
      this.pollMenuInput(dt);
    } else {
      // Keep button state synced so returning from combat into Pause/Victory never triggers stale presses
      this.syncButtonsOnly();
      if (this.focusedEl) {
        this.clearFocus();
      }
      this.lastDir = { x: 0, y: 0 };
      this.repeatTimer = 0;
    }

    if (this.started) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private getConnectedPads(): Gamepad[] {
    try {
      const raw = navigator.getGamepads?.();
      return raw ? Array.from(raw).filter((g): g is Gamepad => !!g && g.connected) : [];
    } catch {
      return [];
    }
  }

  private syncButtonsOnly(): void {
    const pads = this.getConnectedPads();
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      this.prevButtons.set(
        i,
        gp.buttons.map((b) => !!b?.pressed || (b?.value ?? 0) > 0.5),
      );
    }
  }

  private pollMenuInput(dt: number): void {
    const pads = this.getConnectedPads();
    if (pads.length === 0) return;

    let moveX = 0;
    let moveY = 0;
    let pressA = false;
    let pressB = false;
    let pressX = false;
    let pressStart = false;
    let pressLB = false;
    let pressRB = false;

    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      const prev = this.prevButtons.get(i) ?? [];
      const cur: boolean[] = [];

      for (let b = 0; b < gp.buttons.length; b++) {
        const down = !!gp.buttons[b]?.pressed || (gp.buttons[b]?.value ?? 0) > 0.5;
        cur.push(down);
        if (down && !prev[b]) {
          if (b === 0) pressA = true;
          if (b === 1) pressB = true;
          if (b === 2) pressX = true;
          if (b === 4) pressLB = true;
          if (b === 5) pressRB = true;
          if (b === 9) pressStart = true;
        }
      }
      this.prevButtons.set(i, cur);

      // Directional input from D-Pad or left stick
      if (gp.buttons[14]?.pressed) moveX = -1;
      else if (gp.buttons[15]?.pressed) moveX = 1;
      else if (Math.abs(gp.axes[0] ?? 0) > 0.52) moveX = Math.sign(gp.axes[0] ?? 0);

      if (gp.buttons[12]?.pressed) moveY = -1;
      else if (gp.buttons[13]?.pressed) moveY = 1;
      else if (Math.abs(gp.axes[1] ?? 0) > 0.52) moveY = Math.sign(gp.axes[1] ?? 0);
    }

    // Prioritize cardinal axis when pushing diagonally
    if (moveX !== 0 && moveY !== 0) {
      moveY = 0;
    }

    const dirChanged = moveX !== this.lastDir.x || moveY !== this.lastDir.y;
    if (moveX !== 0 || moveY !== 0) {
      if (dirChanged) {
        this.moveFocus(moveX, moveY);
        this.repeatTimer = 0.36;
      } else {
        this.repeatTimer -= dt;
        if (this.repeatTimer <= 0) {
          this.moveFocus(moveX, moveY);
          this.repeatTimer = 0.13;
        }
      }
    } else {
      this.repeatTimer = 0;
    }
    this.lastDir = { x: moveX, y: moveY };

    if (pressLB) {
      this.cycleFocus(-1);
    } else if (pressRB) {
      this.cycleFocus(1);
    }

    if (pressA) {
      const target = this.ensureValidFocus();
      if (target) {
        this.handlers?.onConfirmSound?.();
        target.click();
        // If clicking opened/closed a modal or switched screens, clear stale ref cleanly
        setTimeout(() => this.validateFocusStillInDom(), 60);
      }
      return;
    }

    if (pressB) {
      this.handlers?.onBack();
      setTimeout(() => this.validateFocusStillInDom(), 60);
      return;
    }

    if (pressX) {
      this.handlers?.onSecondary?.();
      setTimeout(() => this.validateFocusStillInDom(), 60);
      return;
    }

    if (pressStart) {
      this.handlers?.onStart();
      setTimeout(() => this.validateFocusStillInDom(), 60);
    }
  }

  private getScopeRoot(): HTMLElement {
    // If a modal overlay is open, confine navigation strictly inside the top modal!
    const overlays = Array.from(
      document.querySelectorAll<HTMLElement>('.fixed.inset-0, .absolute.inset-0.z-30, .z-50.fixed.inset-0'),
    ).filter((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
        return false;
      }
      const r = el.getBoundingClientRect();
      return r.width > 120 && r.height > 120 && el.querySelector(INTERACTIVE_SELECTOR) !== null;
    });
    if (overlays.length > 0) {
      return overlays[overlays.length - 1];
    }
    return document.body;
  }

  private getFocusable(): HTMLElement[] {
    const scope = this.getScopeRoot();
    return Array.from(scope.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR)).filter((el) => {
      if (el.getAttribute('aria-hidden') === 'true') return false;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return false;
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && style.pointerEvents !== 'none';
    });
  }

  private validateFocusStillInDom(): void {
    if (!this.focusedEl) return;
    const valid = this.getFocusable();
    if (!valid.includes(this.focusedEl)) {
      this.clearFocus();
    }
  }

  private ensureValidFocus(): HTMLElement | null {
    const items = this.getFocusable();
    if (items.length === 0) {
      this.clearFocus();
      return null;
    }
    if (this.focusedEl && items.includes(this.focusedEl)) {
      return this.focusedEl;
    }
    // Prefer an element marked data-gp-primary or the first prominent button
    const primary = items.find((el) => el.hasAttribute('data-gp-primary'));
    const next = primary ?? items[0];
    this.setFocused(next);
    return next;
  }

  private setFocused(el: HTMLElement): void {
    if (this.focusedEl === el) return;
    if (this.focusedEl) {
      this.focusedEl.classList.remove(FOCUS_CLASS);
    }
    this.focusedEl = el;
    el.classList.add(FOCUS_CLASS);
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    } catch {
      // Ignore if unsupported
    }
  }

  private cycleFocus(delta: number): void {
    const items = this.getFocusable();
    if (items.length === 0) return;
    const curIdx = this.focusedEl ? items.indexOf(this.focusedEl) : -1;
    const nextIdx =
      curIdx === -1 ? (delta > 0 ? 0 : items.length - 1) : (curIdx + delta + items.length) % items.length;
    this.setFocused(items[nextIdx]);
    this.handlers?.onMoveSound?.();
  }

  private moveFocus(dirX: number, dirY: number): void {
    const items = this.getFocusable();
    if (items.length === 0) return;

    if (!this.focusedEl || !items.includes(this.focusedEl)) {
      const primary = items.find((el) => el.hasAttribute('data-gp-primary')) ?? items[0];
      this.setFocused(primary);
      this.handlers?.onMoveSound?.();
      return;
    }

    const curRect = this.focusedEl.getBoundingClientRect();
    const cx = curRect.left + curRect.width / 2;
    const cy = curRect.top + curRect.height / 2;

    let best: HTMLElement | null = null;
    let bestScore = Infinity;

    for (const el of items) {
      if (el === this.focusedEl) continue;
      const r = el.getBoundingClientRect();
      const tx = r.left + r.width / 2;
      const ty = r.top + r.height / 2;
      const dx = tx - cx;
      const dy = ty - cy;

      // Require element to lie strictly in the pressed direction
      if (dirX > 0 && dx <= 8) continue;
      if (dirX < 0 && dx >= -8) continue;
      if (dirY > 0 && dy <= 8) continue;
      if (dirY < 0 && dy >= -8) continue;

      const primaryDist = dirX !== 0 ? Math.abs(dx) : Math.abs(dy);
      const crossDist = dirX !== 0 ? Math.abs(dy) : Math.abs(dx);
      const score = primaryDist + crossDist * 2.1;

      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (best) {
      this.setFocused(best);
      this.handlers?.onMoveSound?.();
    } else {
      // Gentle wrap fallback so navigation never feels stuck
      this.cycleFocus(dirX > 0 || dirY > 0 ? 1 : -1);
    }
  }
}
