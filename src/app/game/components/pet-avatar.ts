import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PetId } from '../models';

@Component({
  selector: 'app-pet-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="-26 -26 52 50"
      class="w-14 h-14 shrink-0 overflow-visible"
      [class.grayscale]="locked()"
      [class.opacity-60]="locked()"
      aria-hidden="true"
    >
      <circle cx="0" cy="0" r="22" fill="#fff7e6" stroke="#1e1410" stroke-width="2.5" />

      @switch (petId()) {
        @case ('hedgehog') {
          <polygon points="-16,6 -18,-3 -11,-5 -10,-15 -3,-10 0,-18 6,-11 12,-14 14,-4 17,6" fill="#6b4226" stroke="#1e1410" stroke-width="2.2" stroke-linejoin="round" />
          <ellipse cx="2" cy="4" rx="12" ry="9" fill="#e6c89c" stroke="#1e1410" stroke-width="2.2" />
          <circle cx="-7" cy="-4" r="3.5" fill="#c49b66" stroke="#1e1410" stroke-width="1.8" />
          <circle cx="9" cy="-5" r="3.5" fill="#c49b66" stroke="#1e1410" stroke-width="1.8" />
          <circle cx="-1" cy="2" r="2.2" fill="#1e1410" />
          <circle cx="7" cy="2" r="2.2" fill="#1e1410" />
          <circle cx="-2" cy="1" r="0.8" fill="#fff" />
          <circle cx="6" cy="1" r="0.8" fill="#fff" />
          <circle cx="13" cy="4" r="2.5" fill="#1e1410" />
          <circle cx="-5" cy="6" r="2" fill="#f9a8d4" />
        }
        @case ('turtle') {
          <ellipse cx="-9" cy="10" rx="5" ry="3" fill="#86efac" stroke="#1e1410" stroke-width="2" />
          <ellipse cx="5" cy="10" rx="5" ry="3" fill="#86efac" stroke="#1e1410" stroke-width="2" />
          <path d="M-15 5 A13 13 0 0 1 11 5 Z" fill="#3f8f4b" stroke="#1e1410" stroke-width="2.2" />
          <circle cx="-2" cy="0" r="5.5" fill="#a3d977" stroke="#1e1410" stroke-width="1.8" />
          <rect x="-15" y="3" width="26" height="4" fill="#facc15" stroke="#1e1410" stroke-width="1.8" />
          <circle cx="12" cy="2" r="7" fill="#86efac" stroke="#1e1410" stroke-width="2.2" />
          <circle cx="11" cy="0" r="1.8" fill="#1e1410" />
          <circle cx="16" cy="0" r="1.8" fill="#1e1410" />
          <circle cx="14" cy="4.5" r="1.8" fill="#f9a8d4" />
        }
        @case ('owl') {
          <ellipse cx="-13" cy="2" rx="6" ry="9" transform="rotate(-20 -13 2)" fill="#78553a" stroke="#1e1410" stroke-width="2" />
          <ellipse cx="13" cy="2" rx="6" ry="9" transform="rotate(20 13 2)" fill="#78553a" stroke="#1e1410" stroke-width="2" />
          <ellipse cx="0" cy="2" rx="11.5" ry="13" fill="#9c7858" stroke="#1e1410" stroke-width="2.2" />
          <polygon points="-9,-6 -13,-16 -3,-10" fill="#9c7858" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <polygon points="9,-6 13,-16 3,-10" fill="#9c7858" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <ellipse cx="0" cy="7" rx="7" ry="6" fill="#f6e4c1" />
          <circle cx="-4.5" cy="-2" r="4.6" fill="#fde047" stroke="#1e1410" stroke-width="1.8" />
          <circle cx="4.5" cy="-2" r="4.6" fill="#fde047" stroke="#1e1410" stroke-width="1.8" />
          <circle cx="-4.5" cy="-2" r="2.1" fill="#1e1410" />
          <circle cx="4.5" cy="-2" r="2.1" fill="#1e1410" />
          <circle cx="-5.2" cy="-2.8" r="0.8" fill="#fff" />
          <circle cx="3.8" cy="-2.8" r="0.8" fill="#fff" />
          <polygon points="-2.5,2 2.5,2 0,7" fill="#f59e0b" stroke="#1e1410" stroke-width="1.6" />
        }
        @case ('bat') {
          <path d="M-6 0 Q-18 -13 -21 -2 Q-16 6 -11 2 Q-8 7 -5 4 Z" fill="#3b2452" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <path d="M6 0 Q18 -13 21 -2 Q16 6 11 2 Q8 7 5 4 Z" fill="#3b2452" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <polygon points="-4,-8 -10,-18 -10,-4" fill="#5b4273" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <polygon points="4,-8 10,-18 10,-4" fill="#5b4273" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <polygon points="-5,-9 -8,-14 -8,-7" fill="#f472b6" />
          <polygon points="5,-9 8,-14 8,-7" fill="#f472b6" />
          <circle cx="0" cy="1" r="10.5" fill="#5b4273" stroke="#1e1410" stroke-width="2.2" />
          <circle cx="-4" cy="0" r="2.4" fill="#fde047" />
          <circle cx="4" cy="0" r="2.4" fill="#fde047" />
          <polygon points="-3.5,4.5 -2,8 -0.5,4.5" fill="#fff" />
          <polygon points="0.5,4.5 2,8 3.5,4.5" fill="#fff" />
        }
        @case ('penguin') {
          <ellipse cx="-5" cy="12" rx="4.5" ry="2.6" fill="#f97316" stroke="#1e1410" stroke-width="1.8" />
          <ellipse cx="5" cy="12" rx="4.5" ry="2.6" fill="#f97316" stroke="#1e1410" stroke-width="1.8" />
          <ellipse cx="-12" cy="2" rx="4" ry="7" transform="rotate(-18 -12 2)" fill="#1e293b" stroke="#1e1410" stroke-width="1.8" />
          <ellipse cx="12" cy="2" rx="4" ry="7" transform="rotate(18 12 2)" fill="#1e293b" stroke="#1e1410" stroke-width="1.8" />
          <ellipse cx="0" cy="0" rx="11" ry="12.5" fill="#1e293b" stroke="#1e1410" stroke-width="2.2" />
          <ellipse cx="0" cy="4" rx="7.5" ry="8" fill="#f8fafc" />
          <rect x="-9.5" y="-1" width="19" height="4" rx="1.5" fill="#38bdf8" stroke="#1e1410" stroke-width="1.6" />
          <rect x="4" y="2" width="4.5" height="7" rx="1" fill="#38bdf8" stroke="#1e1410" stroke-width="1.6" />
          <circle cx="-3.8" cy="-5" r="2" fill="#1e1410" />
          <circle cx="3.8" cy="-5" r="2" fill="#1e1410" />
          <circle cx="-4.4" cy="-5.8" r="0.7" fill="#fff" />
          <circle cx="3.2" cy="-5.8" r="0.7" fill="#fff" />
          <polygon points="-3.5,-2.5 3.5,-2.5 0,2" fill="#fb923c" stroke="#1e1410" stroke-width="1.5" />
        }
        @case ('golden_chick') {
          <ellipse cx="0" cy="-16" rx="8.5" ry="2.8" fill="none" stroke="#f59e0b" stroke-width="2.6" />
          <ellipse cx="-12" cy="1" rx="6" ry="4.5" transform="rotate(-18 -12 1)" fill="#fbbf24" stroke="#1e1410" stroke-width="1.8" />
          <ellipse cx="12" cy="1" rx="6" ry="4.5" transform="rotate(18 12 1)" fill="#fbbf24" stroke="#1e1410" stroke-width="1.8" />
          <circle cx="0" cy="2" r="11.5" fill="#facc15" stroke="#1e1410" stroke-width="2.2" />
          <circle cx="-2" cy="-10" r="3.2" fill="#ef4444" stroke="#1e1410" stroke-width="1.7" />
          <circle cx="3" cy="-9" r="2.8" fill="#ef4444" stroke="#1e1410" stroke-width="1.7" />
          <circle cx="-4" cy="0" r="2.1" fill="#1e1410" />
          <circle cx="4" cy="0" r="2.1" fill="#1e1410" />
          <circle cx="-4.7" cy="-0.8" r="0.8" fill="#fff" />
          <circle cx="3.3" cy="-0.8" r="0.8" fill="#fff" />
          <polygon points="-3,3 3,3 0,7.5" fill="#f97316" stroke="#1e1410" stroke-width="1.5" />
          <circle cx="-7.5" cy="4.5" r="1.9" fill="#fb7185" />
          <circle cx="7.5" cy="4.5" r="1.9" fill="#fb7185" />
        }
        @case ('fire_fox') {
          <path d="M-7 6 Q-21 4 -18 -8 Q-10 -10 -7 3 Z" fill="#ea580c" stroke="#1e1410" stroke-width="2" />
          <circle cx="-17" cy="-6" r="4" fill="#fde047" />
          <polygon points="-3,-7 -11,-19 -11,-3" fill="#ea580c" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <polygon points="3,-7 11,-19 11,-3" fill="#ea580c" stroke="#1e1410" stroke-width="2" stroke-linejoin="round" />
          <polygon points="-5,-9 -9,-15 -9,-6" fill="#fef3c7" />
          <polygon points="5,-9 9,-15 9,-6" fill="#fef3c7" />
          <circle cx="0" cy="2" r="11" fill="#ea580c" stroke="#1e1410" stroke-width="2.2" />
          <ellipse cx="0" cy="6.5" rx="9.5" ry="5.5" fill="#fff7ed" />
          <circle cx="-4" cy="0" r="2.1" fill="#1e1410" />
          <circle cx="4" cy="0" r="2.1" fill="#1e1410" />
          <circle cx="-4.7" cy="-0.8" r="0.8" fill="#fff" />
          <circle cx="3.3" cy="-0.8" r="0.8" fill="#fff" />
          <circle cx="0" cy="4.5" r="2.2" fill="#1e1410" />
        }
        @case ('mini_dragon') {
          <path d="M-7 7 Q-19 11 -18 -2" fill="none" stroke="#b91c1c" stroke-width="4" stroke-linecap="round" />
          <circle cx="-18" cy="-4" r="4" fill="#fde047" stroke="#1e1410" stroke-width="1.6" />
          <polygon points="-6,-1 -18,-11 -15,3 -7,4" fill="#fb923c" stroke="#1e1410" stroke-width="1.8" stroke-linejoin="round" />
          <polygon points="6,-1 18,-11 15,3 7,4" fill="#fb923c" stroke="#1e1410" stroke-width="1.8" stroke-linejoin="round" />
          <polygon points="-4,-7 -9,-18 -9,-5" fill="#facc15" stroke="#1e1410" stroke-width="1.8" stroke-linejoin="round" />
          <polygon points="4,-7 9,-18 9,-5" fill="#facc15" stroke="#1e1410" stroke-width="1.8" stroke-linejoin="round" />
          <circle cx="0" cy="2" r="11" fill="#dc2626" stroke="#1e1410" stroke-width="2.2" />
          <ellipse cx="0" cy="7" rx="7" ry="4.5" fill="#fde68a" />
          <circle cx="-4" cy="0" r="2.2" fill="#fef08a" />
          <circle cx="4" cy="0" r="2.2" fill="#fef08a" />
          <circle cx="-4" cy="0" r="1" fill="#1e1410" />
          <circle cx="4" cy="0" r="1" fill="#1e1410" />
          <circle cx="-2" cy="5.5" r="1" fill="#1e1410" />
          <circle cx="2" cy="5.5" r="1" fill="#1e1410" />
        }
      }
    </svg>
  `,
})
export class PetAvatar {
  readonly petId = input.required<PetId>();
  readonly locked = input(false);
}
