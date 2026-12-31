import { HERO_MAP, PET_MAP, WEAPON_MAP } from './data';
import { BiomeId, EnemyKind, WeaponDef } from './models';
import {
  FighterEnemy,
  FighterPlayer,
  InteractiveSpot,
  LANE_MAX_Z,
  LANE_MIN_Z,
  Particle,
  Projectile,
  StageHazard,
  WorldPickup,
  WorldRenderState,
} from './sim-types';

const INK = '#1e1410';

interface BiomePalette {
  skyTop: string;
  skyBot: string;
  farHill: string;
  midHill: string;
  groundTop: string;
  groundMid: string;
  groundBot: string;
  pathEdge: string;
  propColor: string;
  ambient: string;
}

const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  castle: {
    skyTop: '#6ec6f5',
    skyBot: '#fef1c4',
    farHill: '#7db45c',
    midHill: '#5a9442',
    groundTop: '#89c053',
    groundMid: '#d5b787',
    groundBot: '#b69062',
    pathEdge: '#806142',
    propColor: '#d9cdb8',
    ambient: 'rgba(255,235,170,0.08)',
  },
  carrot_fields: {
    skyTop: '#56b9f0',
    skyBot: '#ffe79e',
    farHill: '#9cc959',
    midHill: '#77a941',
    groundTop: '#8abf49',
    groundMid: '#c48f55',
    groundBot: '#946233',
    pathEdge: '#664020',
    propColor: '#f26c1d',
    ambient: 'rgba(255,220,120,0.07)',
  },
  forest: {
    skyTop: '#4e8a7e',
    skyBot: '#c6e5b1',
    farHill: '#2d5c45',
    midHill: '#204533',
    groundTop: '#3e7342',
    groundMid: '#5a6b3d',
    groundBot: '#3d4a28',
    pathEdge: '#273018',
    propColor: '#694022',
    ambient: 'rgba(40,90,50,0.09)',
  },
  swamp: {
    skyTop: '#3c2e54',
    skyBot: '#8b79a8',
    farHill: '#39324f',
    midHill: '#2c3d35',
    groundTop: '#4f6142',
    groundMid: '#4c5743',
    groundBot: '#313a2a',
    pathEdge: '#1d2619',
    propColor: '#76b852',
    ambient: 'rgba(132,204,22,0.08)',
  },
  graveyard: {
    skyTop: '#1f2544',
    skyBot: '#536285',
    farHill: '#2c324a',
    midHill: '#22283d',
    groundTop: '#47525e',
    groundMid: '#5c666e',
    groundBot: '#3e464d',
    pathEdge: '#262b30',
    propColor: '#9ca3af',
    ambient: 'rgba(148,163,184,0.07)',
  },
  pirate_bay: {
    skyTop: '#3b82c4',
    skyBot: '#bae6fd',
    farHill: '#0284c7',
    midHill: '#0369a1',
    groundTop: '#8f5a31',
    groundMid: '#a86b3a',
    groundBot: '#7d4b25',
    pathEdge: '#4a2c15',
    propColor: '#5b3822',
    ambient: 'rgba(186,230,253,0.06)',
  },
  ice_mountain: {
    skyTop: '#38bdf8',
    skyBot: '#e0f2fe',
    farHill: '#bae6fd',
    midHill: '#7dd3fc',
    groundTop: '#e0f2fe',
    groundMid: '#c4e4f7',
    groundBot: '#8dc4e8',
    pathEdge: '#4a8ab5',
    propColor: '#ffffff',
    ambient: 'rgba(224,242,254,0.12)',
  },
  factory: {
    skyTop: '#4d3a2c',
    skyBot: '#b57b4a',
    farHill: '#3f3025',
    midHill: '#574231',
    groundTop: '#64748b',
    groundMid: '#475569',
    groundBot: '#334155',
    pathEdge: '#1e293b',
    propColor: '#d97706',
    ambient: 'rgba(245,158,11,0.08)',
  },
  desert: {
    skyTop: '#9c2d1f',
    skyBot: '#f5a142',
    farHill: '#8c3c20',
    midHill: '#b85428',
    groundTop: '#d47e3d',
    groundMid: '#b5652c',
    groundBot: '#87461d',
    pathEdge: '#5c2d11',
    propColor: '#4a2210',
    ambient: 'rgba(251,146,60,0.09)',
  },
  lava_hell: {
    skyTop: '#360d0d',
    skyBot: '#991b1b',
    farHill: '#451212',
    midHill: '#2d0e0e',
    groundTop: '#573632',
    groundMid: '#442b29',
    groundBot: '#291a18',
    pathEdge: '#f97316',
    propColor: '#fb923c',
    ambient: 'rgba(249,115,22,0.12)',
  },
  dark_castle: {
    skyTop: '#1c0f17',
    skyBot: '#5e1a28',
    farHill: '#2b141f',
    midHill: '#3b1c26',
    groundTop: '#4a353b',
    groundMid: '#7c1d2c', // crimson carpet!
    groundBot: '#332227',
    pathEdge: '#f5b324',
    propColor: '#facc15',
    ambient: 'rgba(239,68,68,0.1)',
  },
  arena: {
    skyTop: '#4ea1d9',
    skyBot: '#ffe6aa',
    farHill: '#c9a675',
    midHill: '#ad8958',
    groundTop: '#dec08c',
    groundMid: '#cfa76b',
    groundBot: '#a67f4b',
    pathEdge: '#6e502a',
    propColor: '#e54337',
    ambient: 'rgba(255,235,170,0.06)',
  },
  coral: {
    skyTop: '#06b6d4',
    skyBot: '#fef08a',
    farHill: '#0284c7',
    midHill: '#0d9488',
    groundTop: '#2dd4bf',
    groundMid: '#fde68a',
    groundBot: '#eab308',
    pathEdge: '#0f766e',
    propColor: '#fb7185',
    ambient: 'rgba(45,212,191,0.08)',
  },
  mushroom: {
    skyTop: '#3b0764',
    skyBot: '#c084fc',
    farHill: '#4c1d95',
    midHill: '#6b21a8',
    groundTop: '#a855f7',
    groundMid: '#581c87',
    groundBot: '#3b0764',
    pathEdge: '#2e1065',
    propColor: '#f472b6',
    ambient: 'rgba(192,132,252,0.1)',
  },
  crystal_cave: {
    skyTop: '#0c4a6e',
    skyBot: '#22d3ee',
    farHill: '#075985',
    midHill: '#155e75',
    groundTop: '#67e8f9',
    groundMid: '#164e63',
    groundBot: '#083344',
    pathEdge: '#0e7490',
    propColor: '#a5f3fc',
    ambient: 'rgba(34,211,238,0.1)',
  },
  sky_clouds: {
    skyTop: '#2563eb',
    skyBot: '#dbeafe',
    farHill: '#bfdbfe',
    midHill: '#93c5fd',
    groundTop: '#ffffff',
    groundMid: '#f0f9ff',
    groundBot: '#bae6fd',
    pathEdge: '#f5b324',
    propColor: '#facc15',
    ambient: 'rgba(255,255,255,0.08)',
  },
  candy: {
    skyTop: '#f472b6',
    skyBot: '#fef3c7',
    farHill: '#f9a8d4',
    midHill: '#fb7185',
    groundTop: '#fbcfe8',
    groundMid: '#fde68a',
    groundBot: '#f9a8d4',
    pathEdge: '#be185d',
    propColor: '#ec4899',
    ambient: 'rgba(244,114,182,0.07)',
  },
};

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  state: WorldRenderState,
): void {
  const { viewW, viewH, camX, shakeX, shakeY, map, time } = state;
  const pal = BIOME_PALETTES[map.biome];

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, LANE_MIN_Z + 10);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, viewW + 40, LANE_MIN_Z + 40);

  // Sun / Moon / Volcano Glow
  drawCelestial(ctx, map.biome, viewW, time);

  // 2. Parallax Hills / Distant Landmarks
  drawParallaxMidground(ctx, map.biome, pal, camX, viewW, time);

  // 3. Playable Ground Lane
  drawGroundPlane(ctx, map, pal, camX, viewW, viewH, time);

  // 4. Hazards on ground (poison pools, steam vents, cannon targets, meteor warnings)
  for (const h of state.hazards) {
    drawHazardGround(ctx, h, camX, time);
  }

  // 5. Interactive spots (dig mounds, chests, pet cages, shrines)
  for (const s of state.spots) {
    drawInteractiveSpot(ctx, s, camX, time);
  }

  // 6. Depth-sorted entities (players, enemies, mounts, pickups, airborne hazards)
  interface DrawItem { z: number; draw: () => void; }
  const drawList: DrawItem[] = [];

  for (const p of state.pickups) {
    drawList.push({
      z: p.z,
      draw: () => drawPickup(ctx, p, camX, time),
    });
  }

  for (const m of state.mounts) {
    if (m.riddenBy === null) {
      drawList.push({
        z: m.z,
        draw: () => drawHedgehogMount(ctx, m.x - camX, m.z, 0, m.facing, m.animTime, false),
      });
    }
  }

  for (const e of state.enemies) {
    drawList.push({
      z: e.z,
      draw: () => drawEnemy(ctx, e, camX, time),
    });
  }

  for (const pl of state.players) {
    drawList.push({
      z: pl.z,
      draw: () => drawPlayer(ctx, pl, camX, time),
    });
    if (pl.petId && pl.alive) {
      drawList.push({
        z: pl.petZ + 2,
        draw: () => drawPet(ctx, pl, camX, time),
      });
    }
  }

  for (const h of state.hazards) {
    if (h.kind === 'log' || h.kind === 'avalanche' || h.kind === 'meteor' || h.kind === 'lava_geyser') {
      drawList.push({
        z: h.z + 3,
        draw: () => drawHazardBody(ctx, h, camX),
      });
    }
  }

  for (const proj of state.projectiles) {
    drawList.push({
      z: proj.z + 4,
      draw: () => drawProjectile(ctx, proj, camX, time),
    });
  }

  drawList.sort((a, b) => a.z - b.z);
  for (const item of drawList) {
    item.draw();
  }

  // 7. Lightning arcs
  for (const arc of state.arcs) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, arc.life / arc.maxLife);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    arc.points.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x - camX, pt.y);
      else ctx.lineTo(pt.x - camX, pt.y);
    });
    ctx.stroke();

    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  // 8. Particles
  for (const pt of state.particles) {
    drawParticle(ctx, pt, camX);
  }

  // 9. Atmospheric overlay (snow, ash, fog)
  drawWeatherOverlay(ctx, map.biome, viewW, viewH, time);

  // 10. Floating damage numbers & popups
  for (const ft of state.texts) {
    const a = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = `700 ${ft.size}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.strokeText(ft.text, ft.x - camX, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x - camX, ft.y);
    ctx.restore();
  }

  // Subtle biome color wash
  ctx.fillStyle = pal.ambient;
  ctx.fillRect(-20, -20, viewW + 40, viewH + 40);

  ctx.restore();
}

function drawCelestial(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  viewW: number,
  time: number,
): void {
  const cx = viewW * 0.78;
  const cy = 92;
  ctx.save();

  if (biome === 'graveyard' || biome === 'swamp') {
    // Twinkling night stars
    for (let i = 0; i < 24; i++) {
      const sx = (i * 137 + 40) % viewW;
      const sy = 22 + ((i * 59) % 150);
      const r = 1.5 + Math.abs(Math.sin(time * 2.4 + i)) * 2.1;
      ctx.fillStyle = biome === 'swamp' ? '#d9f99d' : '#fef9c3';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Giant glowing moon (sickly green tint in swamp, silvery blue in graveyard)
    ctx.fillStyle = biome === 'swamp' ? 'rgba(163,230,53,0.2)' : 'rgba(224,242,254,0.24)';
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = biome === 'swamp' ? '#ecfccb' : '#fff5cc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Moon craters
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 8, 8, 0, Math.PI * 2);
    ctx.arc(cx + 14, cy + 12, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (biome === 'ice_mountain') {
    // Shimmering polar aurora ribbons across the icy sky!
    ctx.save();
    for (let band = 0; band < 3; band++) {
      ctx.strokeStyle = band === 0 ? 'rgba(52,211,153,0.34)' : band === 1 ? 'rgba(56,189,248,0.36)' : 'rgba(167,139,250,0.28)';
      ctx.lineWidth = 26;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= viewW; x += 60) {
        const y = 58 + band * 34 + Math.sin(x * 0.008 + time * 1.1 + band) * 24;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    // Crisp winter sun
    ctx.fillStyle = '#f0f9ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'lava_hell' || biome === 'dark_castle') {
    // Blood-red sky glow & rising volcanic smoke plumes
    const pulse = 1 + Math.sin(time * 2.1) * 0.07;
    const rg = ctx.createRadialGradient(cx, cy + 60, 16, cx, cy + 60, 180 * pulse);
    rg.addColorStop(0, biome === 'dark_castle' ? 'rgba(250,204,21,0.45)' : 'rgba(255,140,40,0.62)');
    rg.addColorStop(1, 'rgba(220,38,38,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(cx - 220, cy - 140, 440, 360);
    // Blood moon in Dark Castle
    if (biome === 'dark_castle') {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(viewW * 0.5, 86, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (biome === 'desert') {
    // Huge scorching sunset sun dipping near horizon
    const sx = viewW * 0.52;
    const sy = 205;
    ctx.fillStyle = 'rgba(253,224,71,0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'factory') {
    // Heavy industrial brass smog sky with distant steam clouds
    for (let i = 0; i < 6; i++) {
      const px = ((i * 250 + time * 18) % (viewW + 220)) - 110;
      const py = 54 + (i % 3) * 32;
      ctx.fillStyle = 'rgba(68,52,40,0.42)';
      ctx.beginPath();
      ctx.arc(px, py, 36, 0, Math.PI * 2);
      ctx.arc(px + 34, py - 8, 42, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'forest') {
    // Sunbeams slanting through canopy!
    ctx.fillStyle = 'rgba(254,249,195,0.13)';
    for (let i = 0; i < 5; i++) {
      const bx = i * 280 + Math.sin(time * 0.4 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx - 40, LANE_MIN_Z);
      ctx.lineTo(bx - 130, LANE_MIN_Z);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biome === 'mushroom') {
    // Glowing purple twilight moon & floating spore stars
    for (let i = 0; i < 20; i++) {
      const sx = (i * 127 + 28) % viewW;
      const sy = 20 + ((i * 53) % 140);
      const r = 1.6 + Math.abs(Math.sin(time * 2.2 + i)) * 2.2;
      ctx.fillStyle = i % 2 === 0 ? '#f5d0fe' : '#a5f3fc';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(232,121,249,0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fae8ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'crystal_cave') {
    // Cavern ceiling stalactites & shimmering cyan aurora glow
    ctx.fillStyle = '#082f49';
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    for (let x = 0; x <= viewW + 100; x += 90) {
      ctx.lineTo(x + 45, 42 + ((x / 90) % 3) * 24);
      ctx.lineTo(x + 90, 8);
    }
    ctx.lineTo(viewW + 40, 0);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const gx = (i * 135 + 40) % viewW;
      const gy = 80 + ((i * 47) % 140);
      const glow = 0.28 + Math.abs(Math.sin(time * 2.6 + i)) * 0.55;
      ctx.fillStyle = `rgba(103,232,249,${glow})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'sky_clouds') {
    // Radiant golden sunbeams from high above the clouds
    ctx.fillStyle = 'rgba(255,251,235,0.26)';
    for (let i = 0; i < 5; i++) {
      const bx = i * 270 + Math.sin(time * 0.5 + i) * 20;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 85, 0);
      ctx.lineTo(bx + 15, LANE_MIN_Z);
      ctx.lineTo(bx - 80, LANE_MIN_Z);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 16, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Cheerful sun with golden rays (castle, carrot_fields, pirate_bay, arena, coral, candy)
    ctx.fillStyle = 'rgba(255,235,120,0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.12);
    ctx.fillStyle = 'rgba(253,224,71,0.35)';
    for (let r = 0; r < 8; r++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -62, 10, 18);
    }
    ctx.restore();
    ctx.fillStyle = biome === 'candy' ? '#fde68a' : '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rainbow arch in Rabbit Castle & Candy Island!
    if (biome === 'castle' || biome === 'candy') {
      const rbColors = biome === 'candy'
        ? ['#f472b6', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc']
        : ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8'];
      const rx = biome === 'candy' ? viewW * 0.42 : viewW * 0.24;
      const radBase = biome === 'candy' ? 235 : 185;
      rbColors.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.globalAlpha = biome === 'candy' ? 0.36 : 0.28;
        ctx.lineWidth = biome === 'candy' ? 10 : 8;
        ctx.beginPath();
        ctx.arc(rx, LANE_MIN_Z - 40, radBase - i * (biome === 'candy' ? 10 : 8), Math.PI, 0);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  }

  // Fluffy cartoon clouds for outdoor sunlit levels
  if (
    biome === 'castle' ||
    biome === 'carrot_fields' ||
    biome === 'pirate_bay' ||
    biome === 'arena' ||
    biome === 'graveyard' ||
    biome === 'coral' ||
    biome === 'sky_clouds' ||
    biome === 'candy'
  ) {
    const cloudCount = biome === 'sky_clouds' ? 7 : 4;
    for (let i = 0; i < cloudCount; i++) {
      const x = ((i * (biome === 'sky_clouds' ? 230 : 380) + time * 12) % (viewW + 260)) - 130;
      const y = 52 + (i % 3) * 42;
      ctx.fillStyle =
        biome === 'graveyard'
          ? 'rgba(148,163,184,0.3)'
          : biome === 'candy'
            ? 'rgba(255,241,247,0.92)'
            : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.arc(x + 24, y - 10, 26, 0, Math.PI * 2);
      ctx.arc(x + 50, y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Seagulls in Pirate Bay & Coral Lagoon
  if (biome === 'pirate_bay' || biome === 'coral') {
    ctx.strokeStyle = '#1e1410';
    ctx.lineWidth = 2.5;
    for (let b = 0; b < 4; b++) {
      const bx = ((b * 310 + time * 42) % (viewW + 120)) - 60;
      const by = 80 + (b % 2) * 40 + Math.sin(time * 4 + b) * 6;
      const wing = Math.sin(time * 7 + b) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + wing);
      ctx.quadraticCurveTo(bx - 5, by - 8, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 8, bx + 12, by + wing);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawParallaxMidground(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  pal: BiomePalette,
  camX: number,
  viewW: number,
  time: number,
): void {
  // Far silhouette layer (distinct per biome!)
  const farOffset = -(camX * 0.16) % 360;
  ctx.fillStyle = pal.farHill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  if (biome === 'pirate_bay' || biome === 'coral') {
    // Sparkling ocean waves behind the ship deck or coral beach!
    ctx.fillStyle = biome === 'coral' ? '#0891b2' : '#0284c7';
    ctx.fillRect(-10, LANE_MIN_Z - 140, viewW + 20, 145);
    ctx.strokeStyle = biome === 'coral' ? '#99f6e4' : '#bae6fd';
    ctx.lineWidth = 3;
    for (let w = 0; w < 3; w++) {
      ctx.beginPath();
      for (let x = -20; x <= viewW + 40; x += 40) {
        const wy = LANE_MIN_Z - 120 + w * 38 + Math.sin(x * 0.03 + time * 2.2 + w) * 6;
        if (x === -20) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
  } else if (biome === 'desert') {
    // Flat-topped red canyon mesas
    ctx.beginPath();
    ctx.moveTo(-40, LANE_MIN_Z);
    for (let x = farOffset - 360; x < viewW + 400; x += 240) {
      ctx.lineTo(x + 25, LANE_MIN_Z - 145);
      ctx.lineTo(x + 150, LANE_MIN_Z - 145);
      ctx.lineTo(x + 185, LANE_MIN_Z - 42);
      ctx.lineTo(x + 240, LANE_MIN_Z - 42);
    }
    ctx.lineTo(viewW + 400, LANE_MIN_Z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'factory') {
    // Distant steel factory skyline with smokestacks
    for (let x = farOffset - 360; x < viewW + 400; x += 220) {
      ctx.fillStyle = '#3f3025';
      ctx.fillRect(x, LANE_MIN_Z - 135, 130, 135);
      ctx.strokeRect(x, LANE_MIN_Z - 135, 130, 135);
      ctx.fillRect(x + 145, LANE_MIN_Z - 190, 32, 190);
      ctx.strokeRect(x + 145, LANE_MIN_Z - 190, 32, 190);
      // Warm lit factory windows
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 22, LANE_MIN_Z - 102, 24, 24);
      ctx.fillRect(x + 68, LANE_MIN_Z - 102, 24, 24);
    }
  } else if (biome === 'arena') {
    // Grand Colosseum arched stadium seating!
    ctx.fillStyle = '#c49d68';
    ctx.fillRect(-10, LANE_MIN_Z - 185, viewW + 20, 185);
    ctx.strokeRect(-10, LANE_MIN_Z - 185, viewW + 20, 185);
    for (let x = (-(camX * 0.2) % 120) - 120; x < viewW + 140; x += 120) {
      ctx.fillStyle = '#5c4128';
      ctx.beginPath();
      ctx.arc(x + 60, LANE_MIN_Z - 115, 34, Math.PI, 0);
      ctx.lineTo(x + 94, LANE_MIN_Z - 58);
      ctx.lineTo(x + 26, LANE_MIN_Z - 58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cheering bunny silhouettes in the stands!
      for (let b = 0; b < 3; b++) {
        const bx = x + 36 + b * 24;
        const cheer = Math.abs(Math.sin(time * 5 + x + b)) * 7;
        ctx.fillStyle = b % 2 === 0 ? '#f472b6' : '#fef08a';
        ctx.beginPath();
        ctx.arc(bx, LANE_MIN_Z - 66 - cheer, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(bx - 4, LANE_MIN_Z - 80 - cheer, 3, 9);
        ctx.fillRect(bx + 1, LANE_MIN_Z - 80 - cheer, 3, 9);
      }
    }
  } else if (biome === 'sky_clouds') {
    // Rolling sea of fluffy white clouds and cascading sky waterfalls
    ctx.fillStyle = '#f8fafc';
    for (let x = farOffset - 360; x < viewW + 400; x += 150) {
      ctx.beginPath();
      ctx.arc(x + 75, LANE_MIN_Z - 60, 74, Math.PI, 0);
      ctx.lineTo(x + 150, LANE_MIN_Z);
      ctx.lineTo(x, LANE_MIN_Z);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-40, LANE_MIN_Z);
    for (let x = farOffset - 360; x < viewW + 400; x += 180) {
      const h = biome === 'ice_mountain' || biome === 'lava_hell' || biome === 'dark_castle' || biome === 'crystal_cave' ? 185 : 120;
      if (biome === 'ice_mountain' || biome === 'lava_hell' || biome === 'dark_castle' || biome === 'crystal_cave') {
        ctx.lineTo(x + 90, LANE_MIN_Z - h);
        ctx.lineTo(x + 180, LANE_MIN_Z - 35);
      } else {
        ctx.quadraticCurveTo(x + 90, LANE_MIN_Z - h, x + 180, LANE_MIN_Z - 38);
      }
    }
    ctx.lineTo(viewW + 400, LANE_MIN_Z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Midground landmarks repeated every 280px (denser, richer!)
  const midStep = 280;
  const startIdx = Math.floor((camX * 0.42) / midStep) - 1;
  const endIdx = startIdx + Math.ceil(viewW / midStep) + 3;

  for (let i = startIdx; i <= endIdx; i++) {
    const lx = i * midStep - camX * 0.42;
    drawBiomeLandmark(ctx, biome, pal, lx, LANE_MIN_Z, i, time);
  }

  // Ground horizon strip / wall / railing
  ctx.fillStyle = pal.midHill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.fillRect(-10, LANE_MIN_Z - 26, viewW + 20, 32);
  ctx.strokeRect(-10, LANE_MIN_Z - 26, viewW + 20, 32);
  if (biome === 'pirate_bay') {
    // Wooden ship railing posts
    ctx.fillStyle = '#5c3a21';
    for (let x = (-(camX) % 72) - 72; x < viewW + 72; x += 72) {
      ctx.fillRect(x, LANE_MIN_Z - 48, 12, 34);
      ctx.strokeRect(x, LANE_MIN_Z - 48, 12, 34);
    }
  } else if (biome === 'castle') {
    // White-gold castle courtyard parapet
    for (let x = (-(camX) % 64) - 64; x < viewW + 64; x += 64) {
      ctx.fillStyle = '#e6dac3';
      ctx.fillRect(x, LANE_MIN_Z - 36, 36, 16);
      ctx.strokeRect(x, LANE_MIN_Z - 36, 36, 16);
    }
  }
}

function drawBiomeLandmark(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  pal: BiomePalette,
  x: number,
  groundY: number,
  idx: number,
  time: number,
): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  if (biome === 'castle' || biome === 'arena') {
    // Castle wall towers with carrot banners
    ctx.fillStyle = biome === 'arena' ? '#d8b787' : '#ded2bd';
    ctx.fillRect(x + 20, groundY - 145, 72, 130);
    ctx.strokeRect(x + 20, groundY - 145, 72, 130);
    // Battlements
    for (let b = 0; b < 3; b++) {
      ctx.fillRect(x + 20 + b * 24, groundY - 163, 20, 20);
      ctx.strokeRect(x + 20 + b * 24, groundY - 163, 20, 20);
    }
    // Conical roof
    ctx.fillStyle = biome === 'arena' ? '#e54337' : '#e0533c';
    ctx.beginPath();
    ctx.moveTo(x + 12, groundY - 160);
    ctx.lineTo(x + 56, groundY - 220);
    ctx.lineTo(x + 100, groundY - 160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Carrot flag
    const wave = Math.sin(time * 4 + idx) * 6;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(x + 56, groundY - 220);
    ctx.lineTo(x + 56, groundY - 246);
    ctx.lineTo(x + 92, groundY - 236 + wave);
    ctx.lineTo(x + 56, groundY - 226);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Window
    ctx.fillStyle = '#3a2a1d';
    ctx.beginPath();
    ctx.arc(x + 56, groundY - 104, 10, Math.PI, 0);
    ctx.lineTo(x + 66, groundY - 82);
    ctx.lineTo(x + 46, groundY - 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'carrot_fields') {
    if (idx % 2 === 0) {
      // Spinning windmill
      ctx.fillStyle = '#e7cfa3';
      ctx.beginPath();
      ctx.moveTo(x + 60, groundY - 140);
      ctx.lineTo(x + 110, groundY - 140);
      ctx.lineTo(x + 126, groundY - 20);
      ctx.lineTo(x + 44, groundY - 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(x + 85, groundY - 140, 28, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(x + 85, groundY - 122);
      ctx.rotate(time * 0.9 + idx);
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-5, -66, 16, 58);
        ctx.strokeRect(-5, -66, 16, 58);
      }
      ctx.restore();
    } else {
      // Giant hay bale & carrot sign
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(x + 140, groundY - 40, 38, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (biome === 'forest') {
    // Tall pine trees
    for (let t = 0; t < 2; t++) {
      const tx = x + 60 + t * 140;
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(tx - 10, groundY - 95, 20, 80);
      ctx.strokeRect(tx - 10, groundY - 95, 20, 80);
      ctx.fillStyle = t === 0 ? '#2f7d43' : '#3a9150';
      for (let layer = 0; layer < 3; layer++) {
        const ly = groundY - 82 - layer * 42;
        const lw = 52 - layer * 10;
        ctx.beginPath();
        ctx.moveTo(tx - lw, ly);
        ctx.lineTo(tx, ly - 58);
        ctx.lineTo(tx + lw, ly);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (biome === 'swamp') {
    // Gnarled dead tree & glowing mushrooms
    ctx.fillStyle = '#4a3d3b';
    ctx.fillRect(x + 80, groundY - 125, 22, 105);
    ctx.strokeRect(x + 80, groundY - 125, 22, 105);
    ctx.beginPath();
    ctx.moveTo(x + 82, groundY - 96);
    ctx.lineTo(x + 42, groundY - 135);
    ctx.moveTo(x + 100, groundY - 108);
    ctx.lineTo(x + 144, groundY - 144);
    ctx.stroke();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(x + 165, groundY - 28, 12, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'graveyard') {
    // Tombstones & iron fence
    ctx.fillStyle = '#737c85';
    ctx.beginPath();
    ctx.arc(x + 60, groundY - 68, 22, Math.PI, 0);
    ctx.lineTo(x + 82, groundY - 20);
    ctx.lineTo(x + 38, groundY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cross
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(x + 180, groundY - 95, 16, 75);
    ctx.strokeRect(x + 180, groundY - 95, 16, 75);
    ctx.fillRect(x + 162, groundY - 78, 52, 14);
    ctx.strokeRect(x + 162, groundY - 78, 52, 14);
  } else if (biome === 'pirate_bay') {
    // Ship masts & billowing sails
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(x + 110, groundY - 220, 18, 200);
    ctx.strokeRect(x + 110, groundY - 220, 18, 200);
    ctx.fillStyle = '#f8f0dc';
    ctx.beginPath();
    ctx.moveTo(x + 42, groundY - 190);
    ctx.quadraticCurveTo(x + 125, groundY - 145, x + 42, groundY - 82);
    ctx.lineTo(x + 190, groundY - 82);
    ctx.quadraticCurveTo(x + 220, groundY - 140, x + 190, groundY - 190);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Skull dot motif
    ctx.fillStyle = '#1e1410';
    ctx.beginPath();
    ctx.arc(x + 128, groundY - 135, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (biome === 'ice_mountain') {
    // Snow peaks & icicles
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.moveTo(x + 20, groundY - 20);
    ctx.lineTo(x + 115, groundY - 175);
    ctx.lineTo(x + 210, groundY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(x + 115, groundY - 175);
    ctx.lineTo(x + 152, groundY - 110);
    ctx.lineTo(x + 210, groundY - 20);
    ctx.lineTo(x + 122, groundY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'factory') {
    // Brass steam pipes & spinning gear
    ctx.fillStyle = '#92400e';
    ctx.fillRect(x + 30, groundY - 190, 38, 175);
    ctx.strokeRect(x + 30, groundY - 190, 38, 175);
    // Spinning gear
    ctx.save();
    ctx.translate(x + 185, groundY - 108);
    ctx.rotate(time * 0.8 + idx);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    for (let g = 0; g < 8; g++) {
      const a = (g / 8) * Math.PI * 2;
      const r1 = 36;
      const r2 = 46;
      ctx.lineTo(Math.cos(a - 0.14) * r1, Math.sin(a - 0.14) * r1);
      ctx.lineTo(Math.cos(a - 0.1) * r2, Math.sin(a - 0.1) * r2);
      ctx.lineTo(Math.cos(a + 0.1) * r2, Math.sin(a + 0.1) * r2);
      ctx.lineTo(Math.cos(a + 0.14) * r1, Math.sin(a + 0.14) * r1);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (biome === 'desert') {
    // Red canyon arch & burning stump
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.moveTo(x + 40, groundY - 20);
    ctx.lineTo(x + 64, groundY - 140);
    ctx.lineTo(x + 168, groundY - 148);
    ctx.lineTo(x + 190, groundY - 20);
    ctx.lineTo(x + 148, groundY - 20);
    ctx.quadraticCurveTo(x + 115, groundY - 108, x + 82, groundY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'lava_hell' || biome === 'dark_castle') {
    // Jagged dark obsidian pillar & glowing lava torch
    ctx.fillStyle = biome === 'dark_castle' ? '#2e1620' : '#261210';
    ctx.fillRect(x + 56, groundY - 190, 48, 175);
    ctx.strokeRect(x + 56, groundY - 190, 48, 175);
    if (biome === 'dark_castle') {
      ctx.fillStyle = '#f5b324';
      ctx.fillRect(x + 74, groundY - 150, 12, 85);
      ctx.strokeRect(x + 74, groundY - 150, 12, 85);
    }
    // Torch flame
    const fH = 18 + Math.sin(time * 9 + idx) * 5;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(x + 64, groundY - 120);
    ctx.quadraticCurveTo(x + 80, groundY - 120 - fH * 2, x + 96, groundY - 120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'coral') {
    // Swaying tropical palm tree + pink coral arch
    const sway = Math.sin(time * 1.8 + idx) * 8;
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(x + 68, groundY - 20);
    ctx.quadraticCurveTo(x + 56 + sway * 0.4, groundY - 105, x + 78 + sway, groundY - 175);
    ctx.lineTo(x + 92 + sway, groundY - 175);
    ctx.quadraticCurveTo(x + 72 + sway * 0.4, groundY - 105, x + 86, groundY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath();
      ctx.ellipse(x + 84 + sway + f * 24, groundY - 176 + Math.abs(f) * 9, 28, 9, f * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Pink coral cluster
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(x + 190, groundY - 40, 20, Math.PI, 0);
    ctx.arc(x + 214, groundY - 48, 16, Math.PI, 0);
    ctx.arc(x + 170, groundY - 36, 14, Math.PI, 0);
    ctx.lineTo(x + 230, groundY - 20);
    ctx.lineTo(x + 156, groundY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'mushroom') {
    // Giant spotted magical toadstools
    const capColor = idx % 2 === 0 ? '#ef4444' : '#d946ef';
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.roundRect(x + 92, groundY - 125, 36, 110, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.arc(x + 110, groundY - 120, 68, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White glowing cap spots
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(x + 80, groundY - 150, 11, 0, Math.PI * 2);
    ctx.arc(x + 118, groundY - 166, 13, 0, Math.PI * 2);
    ctx.arc(x + 146, groundY - 142, 9, 0, Math.PI * 2);
    ctx.fill();
    // Smaller side mushroom
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x + 206, groundY - 62, 18, 46);
    ctx.strokeRect(x + 206, groundY - 62, 18, 46);
    ctx.fillStyle = idx % 2 === 0 ? '#a855f7' : '#fb923c';
    ctx.beginPath();
    ctx.arc(x + 215, groundY - 60, 32, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'crystal_cave') {
    // Tall glowing crystal prism clusters
    const colors = ['#22d3ee', '#38bdf8', '#a78bfa'];
    for (let c = 0; c < 3; c++) {
      const cx = x + 78 + c * 46;
      const ch = c === 1 ? 185 : c === 0 ? 128 : 148;
      ctx.fillStyle = colors[(c + Math.abs(idx)) % colors.length];
      ctx.beginPath();
      ctx.moveTo(cx - 22, groundY - 20);
      ctx.lineTo(cx - 10, groundY - ch + 28);
      ctx.lineTo(cx, groundY - ch);
      ctx.lineTo(cx + 16, groundY - ch + 30);
      ctx.lineTo(cx + 22, groundY - 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(cx - 4, groundY - ch + 8);
      ctx.lineTo(cx + 8, groundY - ch + 34);
      ctx.lineTo(cx + 2, groundY - 28);
      ctx.lineTo(cx - 8, groundY - 28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biome === 'sky_clouds') {
    // Golden floating castle spire over drifting clouds
    const bob = Math.sin(time * 1.4 + idx) * 6;
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(x + 62, groundY - 178 + bob, 66, 130);
    ctx.strokeRect(x + 62, groundY - 178 + bob, 66, 130);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(x + 52, groundY - 178 + bob);
    ctx.lineTo(x + 95, groundY - 242 + bob);
    ctx.lineTo(x + 138, groundY - 178 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cloud base under spire
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 60, groundY - 46 + bob, 26, 0, Math.PI * 2);
    ctx.arc(x + 95, groundY - 42 + bob, 32, 0, Math.PI * 2);
    ctx.arc(x + 130, groundY - 46 + bob, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Falling waterfall ribbon
    ctx.fillStyle = 'rgba(56,189,248,0.55)';
    ctx.fillRect(x + 205, groundY - 140, 26, 125);
  } else if (biome === 'candy') {
    // Giant swirl lollipop + candy cane + gingerbread peak
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 68, groundY - 156, 12, 138);
    ctx.strokeRect(x + 68, groundY - 156, 12, 138);
    ctx.fillStyle = idx % 2 === 0 ? '#ec4899' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(x + 74, groundY - 160, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x + 74, groundY - 160, 24, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    // Striped candy cane
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 195, groundY - 22);
    ctx.lineTo(x + 195, groundY - 122);
    ctx.arc(x + 215, groundY - 122, 20, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(x + 195, groundY - 22);
    ctx.lineTo(x + 195, groundY - 122);
    ctx.arc(x + 215, groundY - 122, 20, Math.PI, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
  }
  ctx.restore();
}

function drawGroundPlane(
  ctx: CanvasRenderingContext2D,
  map: WorldRenderState['map'],
  pal: BiomePalette,
  camX: number,
  viewW: number,
  viewH: number,
  time: number,
): void {
  // Top grass/edge band
  ctx.fillStyle = pal.groundTop;
  ctx.fillRect(-10, LANE_MIN_Z - 14, viewW + 20, 32);

  // Main playable lane gradient
  const gg = ctx.createLinearGradient(0, LANE_MIN_Z, 0, viewH);
  gg.addColorStop(0, pal.groundMid);
  gg.addColorStop(0.76, pal.groundMid);
  gg.addColorStop(1, pal.groundBot);
  ctx.fillStyle = gg;
  ctx.fillRect(-10, LANE_MIN_Z + 4, viewW + 20, viewH - LANE_MIN_Z + 20);

  // Subtle floor texture lines / conveyor / crimson carpet / planks
  ctx.save();
  if (map.biome === 'dark_castle') {
    // Royal crimson carpet down the middle with gold trim
    ctx.fillStyle = '#8b1e2e';
    ctx.fillRect(-10, LANE_MIN_Z + 52, viewW + 20, 155);
    ctx.strokeStyle = '#f5b324';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, LANE_MIN_Z + 54);
    ctx.lineTo(viewW + 10, LANE_MIN_Z + 54);
    ctx.moveTo(-10, LANE_MIN_Z + 205);
    ctx.lineTo(viewW + 10, LANE_MIN_Z + 205);
    ctx.stroke();
  } else if (map.conveyor) {
    // Moving brass conveyor chevrons
    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, LANE_MIN_Z + 68, viewW + 20, 120);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    const offset = ((-time * 90 - camX) % 70 + 70) % 70;
    for (let x = offset - 70; x < viewW + 70; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x + 20, LANE_MIN_Z + 82);
      ctx.lineTo(x, LANE_MIN_Z + 128);
      ctx.lineTo(x + 20, LANE_MIN_Z + 174);
      ctx.stroke();
    }
  } else if (map.biome === 'pirate_bay') {
    // Ship wooden deck planks
    ctx.strokeStyle = pal.pathEdge;
    ctx.lineWidth = 3;
    for (let y = LANE_MIN_Z + 38; y < LANE_MAX_Z + 40; y += 44) {
      ctx.beginPath();
      ctx.moveTo(-10, y);
      ctx.lineTo(viewW + 10, y);
      ctx.stroke();
    }
  } else if (map.biome === 'lava_hell') {
    // Glowing lava river below the bridge
    const lg = ctx.createLinearGradient(0, LANE_MAX_Z + 8, 0, viewH);
    lg.addColorStop(0, '#f97316');
    lg.addColorStop(1, '#dc2626');
    ctx.fillStyle = lg;
    ctx.fillRect(-10, LANE_MAX_Z + 10, viewW + 20, viewH - LANE_MAX_Z);
    // Bubbling highlights
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 8; i++) {
      const bx = ((i * 210 - camX * 0.8 + time * 18) % (viewW + 160) + (viewW + 160)) % (viewW + 160) - 80;
      const by = LANE_MAX_Z + 30 + (i % 3) * 18;
      ctx.beginPath();
      ctx.ellipse(bx, by, 18 + Math.sin(time * 4 + i) * 6, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (map.biome === 'castle') {
    // Sunlit cobblestone courtyard
    const step = 110;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.strokeStyle = 'rgba(128,97,66,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 10, LANE_MIN_Z + 34, 48, 22, 8);
      ctx.roundRect(x + 56, LANE_MIN_Z + 112, 54, 24, 8);
      ctx.roundRect(x + 18, LANE_MIN_Z + 190, 44, 22, 8);
      ctx.fill();
      ctx.stroke();
    }
  } else if (map.biome === 'carrot_fields') {
    // Plowed soil rows with leafy green carrot tufts!
    const step = 120;
    const startX = -((camX % step) + step) % step;
    for (let row = 0; row < 3; row++) {
      const ry = LANE_MIN_Z + 56 + row * 72;
      ctx.fillStyle = 'rgba(92,58,28,0.24)';
      ctx.fillRect(-10, ry, viewW + 20, 18);
      for (let x = startX; x < viewW + step; x += step) {
        const tx = x + row * 38;
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(tx, ry - 2, 5, 11, -0.35, 0, Math.PI * 2);
        ctx.ellipse(tx + 7, ry - 3, 5, 11, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(tx + 3.5, ry + 6, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (map.biome === 'forest') {
    // Mossy patches & red toadstools along edge
    const step = 150;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(34,197,94,0.25)';
      ctx.beginPath();
      ctx.ellipse(x + 50, LANE_MIN_Z + 80, 40, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 115, LANE_MIN_Z + 195, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny mushroom along top edge
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(x + 28, LANE_MIN_Z + 4, 8, 12);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(x + 32, LANE_MIN_Z + 4, 11, Math.PI, 0);
      ctx.fill();
    }
  } else if (map.biome === 'swamp') {
    // Bubbling murky puddles
    const step = 180;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(132,204,22,0.22)';
      ctx.beginPath();
      ctx.ellipse(x + 70, LANE_MIN_Z + 110, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (map.biome === 'graveyard') {
    // Cracked stone path & scattered skulls
    const step = 160;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.strokeStyle = 'rgba(30,20,16,0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 20, LANE_MIN_Z + 90);
      ctx.lineTo(x + 48, LANE_MIN_Z + 106);
      ctx.lineTo(x + 74, LANE_MIN_Z + 96);
      ctx.stroke();
    }
  } else if (map.biome === 'desert') {
    // Wind-swept sand dunes & cracks
    const step = 160;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(255,214,153,0.22)';
      ctx.beginPath();
      ctx.ellipse(x + 75, LANE_MIN_Z + 80, 56, 12, -0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (map.biome === 'arena') {
    // Colosseum battle circle markings!
    ctx.strokeStyle = 'rgba(229,67,55,0.38)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(viewW * 0.5, (LANE_MIN_Z + LANE_MAX_Z) * 0.5, 220, 74, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (map.biome === 'coral') {
    // Golden sand ripples & turquoise tide wash along bottom
    const step = 160;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.ellipse(x + 70, LANE_MIN_Z + 80, 48, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(6,182,212,0.55)';
    ctx.fillRect(-10, LANE_MAX_Z - 6, viewW + 20, 18);
  } else if (map.biome === 'mushroom') {
    // Glowing lilac moss patches
    const step = 150;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(232,121,249,0.28)';
      ctx.beginPath();
      ctx.ellipse(x + 65, LANE_MIN_Z + 96, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (map.biome === 'sky_clouds') {
    // Golden cloud-road paving tiles
    const step = 120;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(250,204,21,0.22)';
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 12, LANE_MIN_Z + 66, 84, 34, 16);
      ctx.roundRect(x + 48, LANE_MIN_Z + 144, 80, 32, 16);
      ctx.fill();
      ctx.stroke();
    }
  } else if (map.biome === 'candy') {
    // Pastel candy sprinkles across biscuit path!
    const sprinkleCols = ['#ec4899', '#38bdf8', '#22c55e', '#f97316', '#a855f7'];
    const step = 120;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = sprinkleCols[s];
        ctx.beginPath();
        ctx.roundRect(x + 16 + s * 22, LANE_MIN_Z + 44 + ((s * 43) % 165), 14, 5, 3);
        ctx.fill();
      }
    }
  } else {
    // Ice sheen / generic pebbles
    const step = 130;
    const startX = -((camX % step) + step) % step;
    for (let x = startX; x < viewW + step; x += step) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.beginPath();
      ctx.ellipse(x + 40, LANE_MIN_Z + 70, 22, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 95, LANE_MIN_Z + 185, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (map.slippery) {
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.moveTo(x + 15, LANE_MIN_Z + 14);
        ctx.lineTo(x + 55, LANE_MIN_Z + 14);
        ctx.lineTo(x + 25, LANE_MIN_Z + 210);
        ctx.lineTo(x - 15, LANE_MIN_Z + 210);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Border lines
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-10, LANE_MIN_Z + 2);
  ctx.lineTo(viewW + 10, LANE_MIN_Z + 2);
  ctx.moveTo(-10, LANE_MAX_Z + 12);
  ctx.lineTo(viewW + 10, LANE_MAX_Z + 12);
  ctx.stroke();

  // Foreground bottom grass/trim
  if (map.biome !== 'lava_hell') {
    ctx.fillStyle = pal.pathEdge;
    ctx.fillRect(-10, LANE_MAX_Z + 14, viewW + 20, viewH - LANE_MAX_Z);
  }
  ctx.restore();
}

function drawHazardGround(
  ctx: CanvasRenderingContext2D,
  h: StageHazard,
  camX: number,
  time: number,
): void {
  const sx = h.x - camX;
  ctx.save();
  if (h.kind === 'poison_pool') {
    ctx.fillStyle = '#65a30d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, h.z, h.radius, h.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bef264';
    const bR = 5 + Math.abs(Math.sin(time * 4 + h.id)) * 7;
    ctx.beginPath();
    ctx.arc(sx - 12, h.z - 2, bR, 0, Math.PI * 2);
    ctx.arc(sx + 16, h.z + 4, bR * 0.65, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    h.kind === 'cannon_target' ||
    h.kind === 'meteor' ||
    h.kind === 'lava_geyser' ||
    h.kind === 'log' ||
    h.kind === 'avalanche'
  ) {
    const prog = Math.min(1, 1 - h.timer / Math.max(0.01, h.maxTimer));
    ctx.strokeStyle = h.kind === 'avalanche' ? '#0284c7' : '#ef4444';
    ctx.lineWidth = 4;
    ctx.fillStyle =
      h.kind === 'avalanche'
        ? `rgba(56,189,248,${0.18 + prog * 0.25})`
        : `rgba(239,68,68,${0.18 + prog * 0.28})`;
    ctx.beginPath();
    ctx.ellipse(sx, h.z, h.radius, h.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (h.kind === 'steam_vent') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, h.z, h.radius * 0.72, h.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (h.active) {
      ctx.fillStyle = 'rgba(241,245,249,0.78)';
      ctx.beginPath();
      ctx.moveTo(sx - 20, h.z);
      ctx.lineTo(sx - 38, h.z - 150);
      ctx.lineTo(sx + 38, h.z - 150);
      ctx.lineTo(sx + 20, h.z);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawHazardBody(
  ctx: CanvasRenderingContext2D,
  h: StageHazard,
  camX: number,
): void {
  const sx = h.x - camX;
  const sy = h.z - h.y;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;

  if (h.kind === 'log') {
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(sx - 44, sy - 20, 88, 36, 12);
    ctx.fill();
    ctx.stroke();
  } else if (h.kind === 'avalanche') {
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(sx, sy - 24, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (h.kind === 'meteor') {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(sx, sy - 18, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(sx, sy - 18, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === 'lava_geyser' && h.active) {
    const grad = ctx.createLinearGradient(sx, h.z, sx, h.z - 165);
    grad.addColorStop(0, '#dc2626');
    grad.addColorStop(0.6, '#f97316');
    grad.addColorStop(1, '#fde047');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx - 24, h.z + 6);
    ctx.quadraticCurveTo(sx - 36, h.z - 90, sx - 16, h.z - 165);
    ctx.lineTo(sx + 16, h.z - 165);
    ctx.quadraticCurveTo(sx + 36, h.z - 90, sx + 24, h.z + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawInteractiveSpot(
  ctx: CanvasRenderingContext2D,
  s: InteractiveSpot,
  camX: number,
  time: number,
): void {
  const sx = s.x - camX;
  const sy = s.z;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  if (s.kind === 'dig') {
    ctx.fillStyle = s.used ? '#6b4c30' : '#a16c3a';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!s.used) {
      const pulse = 0.8 + Math.sin(time * 5) * 0.2;
      ctx.strokeStyle = `rgba(250,204,21,${pulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy - 6);
      ctx.lineTo(sx + 10, sy + 6);
      ctx.moveTo(sx + 10, sy - 6);
      ctx.lineTo(sx - 10, sy + 6);
      ctx.stroke();
    }
  } else if (s.kind === 'chest') {
    // Golden treasure chest in Černý hrad
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 4, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(sx - 28, sy - 30, 56, 30);
    ctx.strokeRect(sx - 28, sy - 30, 56, 30);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx - 30, sy - (s.used ? 44 : 38), 60, 12);
    ctx.strokeRect(sx - 30, sy - (s.used ? 44 : 38), 60, 12);
    ctx.fillRect(sx - 7, sy - 24, 14, 14);
    ctx.strokeRect(sx - 7, sy - 24, 14, 14);
    if (!s.used) {
      drawSparkle(ctx, sx, sy - 46 + Math.sin(time * 5) * 5, 9, '#fef08a');
    }
  } else if (s.kind === 'pet_cage' && s.petId && !s.used) {
    const pet = PET_MAP[s.petId];
    // Soft glow
    ctx.fillStyle = 'rgba(250,204,21,0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy - 26, 36 + Math.sin(time * 5) * 4, 0, Math.PI * 2);
    ctx.fill();

    // Cute trapped pet silhouette inside wooden/gold cage
    drawPetSprite(ctx, s.petId, pet.color, pet.accent, sx, sy - 20 + Math.sin(time * 4) * 3, time);
    ctx.strokeStyle = '#3a2214';
    ctx.lineWidth = 4;
    ctx.strokeRect(sx - 24, sy - 48, 48, 48);
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy - 48);
    ctx.lineTo(sx - 8, sy);
    ctx.moveTo(sx + 8, sy - 48);
    ctx.lineTo(sx + 8, sy);
    ctx.stroke();
  } else if (s.kind === 'carrot_patch' && !s.used) {
    // Carrot tops sticking out of dirt
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 10, 9, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(sx - 5, sy - 26, 5, 10, -0.3, 0, Math.PI * 2);
    ctx.ellipse(sx + 5, sy - 26, 5, 10, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawShadow(ctx: CanvasRenderingContext2D, x: number, z: number, rx: number, y: number): void {
  const s = Math.max(0.35, 1 - y / 220);
  ctx.fillStyle = 'rgba(20,12,8,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, z + 2, rx * s, rx * 0.34 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: FighterPlayer,
  camX: number,
  time: number,
): void {
  const hero = HERO_MAP[p.heroId];
  const weapon = WEAPON_MAP[p.weaponId];
  const sx = p.x - camX;
  const sy = p.z - p.y;
  const buffScale = p.buffTimer > 0 ? 1.48 : 1;

  drawShadow(ctx, sx, p.z, 26 * buffScale, p.y);

  ctx.save();
  ctx.translate(sx, sy);

  // Blink on invulnerability
  if (p.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0 && p.alive) {
    ctx.globalAlpha = 0.65;
  }

  // Buff aura (Giant Carrot!)
  if (p.buffTimer > 0 && p.alive) {
    const pulse = 1 + Math.sin(time * 14) * 0.08;
    ctx.fillStyle = 'rgba(249,115,22,0.24)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -40 * buffScale, 44 * pulse, 58 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Mount underneath
  if (p.ridingHedgehog && p.alive) {
    drawHedgehogMount(ctx, 0, 12, 0, p.facing, p.animTime, true);
    ctx.translate(0, -24);
  }

  // Downed state (co-op revive)
  if (!p.alive) {
    ctx.save();
    ctx.rotate(p.facing * 1.45);
    ctx.fillStyle = hero.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-20, -18, 40, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // Revive hint ring
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -48, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.08, p.reviveProgress));
    ctx.stroke();
    ctx.font = '700 11px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeText('OŽIV!', 0, -70);
    ctx.fillText('OŽIV!', 0, -70);
    ctx.restore();
    return;
  }

  const walkBob = p.state === 'walk' ? Math.abs(Math.sin(p.animTime * 12)) * 6 : Math.sin(time * 4 + p.slot) * 1.5;
  const legSwing = p.state === 'walk' ? Math.sin(p.animTime * 12) * 8 : 0;
  const earFlop = p.state === 'walk' ? Math.sin(p.animTime * 12) * 0.18 : Math.sin(time * 3 + p.slot) * 0.05;

  ctx.scale(p.facing * buffScale, buffScale);
  if (p.state === 'hurt') {
    ctx.rotate(-0.25);
  }
  ctx.translate(0, -walkBob);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Cape
  ctx.fillStyle = hero.capeColor;
  ctx.beginPath();
  ctx.moveTo(-10, -44);
  ctx.quadraticCurveTo(-28 - (p.state === 'walk' ? 6 : 0), -26, -24, -10);
  ctx.lineTo(-4, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Legs
  ctx.fillStyle = hero.darkColor;
  ctx.beginPath();
  ctx.roundRect(-12 + legSwing * 0.5, -16, 10, 16, 4);
  ctx.roundRect(2 - legSwing * 0.5, -16, 10, 16, 4);
  ctx.fill();
  ctx.stroke();

  // Muscular torso if Giant Carrot buff active!
  const torsoW = p.buffTimer > 0 ? 44 : 32;
  ctx.fillStyle = p.flashTimer > 0 ? '#ffffff' : hero.color;
  ctx.beginPath();
  ctx.roundRect(-torsoW / 2, -46, torsoW, 34, 10);
  ctx.fill();
  ctx.stroke();

  // Chest crest
  ctx.fillStyle = hero.accentColor;
  ctx.beginPath();
  ctx.arc(2, -31, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Long expressive bunny ears popping out of helmet!
  ctx.save();
  ctx.translate(-5, -72);
  ctx.rotate(-0.2 + earFlop);
  ctx.fillStyle = p.flashTimer > 0 ? '#fff' : hero.color;
  ctx.beginPath();
  ctx.ellipse(0, -14, 7, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f9c2c9';
  ctx.beginPath();
  ctx.ellipse(0, -13, 3.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(7, -73);
  ctx.rotate(0.14 - earFlop * 0.8);
  ctx.fillStyle = p.flashTimer > 0 ? '#fff' : hero.color;
  ctx.beginPath();
  ctx.ellipse(0, -14, 7, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f9c2c9';
  ctx.beginPath();
  ctx.ellipse(0, -13, 3.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Castle-Crashers style big round helmet head
  ctx.fillStyle = p.flashTimer > 0 ? '#ffffff' : hero.color;
  ctx.beginPath();
  ctx.arc(0, -58, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helmet visor slit & determined bunny face
  ctx.fillStyle = '#fde6cc';
  ctx.beginPath();
  ctx.roundRect(-7, -64, 21, 14, 5);
  ctx.fill();
  ctx.stroke();

  // Cute angry/heroic eyes
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(1, -57, 2.4, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(10, -57, 2.4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bunny buck teeth grin!
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, -53, 4, 3);
  ctx.strokeRect(3, -53, 4, 3);

  // Wooden shield when blocking or Red Bunny
  if (p.state === 'block') {
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.roundRect(12, -52, 16, 36, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(20, -34, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Weapon swing arm
  ctx.save();
  ctx.translate(10, -36);
  let swingAngle = -0.35;
  if (p.state === 'attack') {
    const t = 1 - p.stateTimer / 0.22;
    swingAngle = p.attackSeq % 2 === 0 ? -1.4 + t * 2.5 : 1.1 - t * 2.4;
  } else if (p.state === 'heavy') {
    const t = 1 - p.stateTimer / 0.34;
    swingAngle = -1.9 + t * 3.1;
  } else if (p.state === 'magic') {
    swingAngle = -0.9;
  }
  ctx.rotate(swingAngle);
  drawWeapon(ctx, weapon);
  ctx.restore();

  // Slash arc smear on attack
  if (p.state === 'attack' || p.state === 'heavy') {
    ctx.save();
    ctx.strokeStyle = hero.accentColor;
    ctx.lineWidth = p.state === 'heavy' ? 10 : 6;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(12, -32, p.state === 'heavy' ? 48 : 38, -1.1, 0.9);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Player badge above head (P1, P2, AI)
  ctx.save();
  const labelY = sy - (p.ridingHedgehog ? 124 : 102) * buffScale;
  ctx.font = '700 12px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  const tag = p.control === 'p1' ? 'H1' : p.control === 'p2' ? 'H2' : `AI${p.slot + 1}`;
  ctx.strokeText(tag, sx, labelY);
  ctx.fillStyle = p.control === 'ai' ? '#fef08a' : '#ffffff';
  ctx.fillText(tag, sx, labelY);
  ctx.restore();
}

function drawWeapon(ctx: CanvasRenderingContext2D, w: WeaponDef): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.fillStyle = w.color;
  switch (w.style) {
    case 'spear':
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, -48, 5, 62);
      ctx.strokeRect(-2, -48, 5, 62);
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.moveTo(-6, -46);
      ctx.lineTo(0.5, -70);
      ctx.lineTo(7, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'club':
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-10, -44);
      ctx.lineTo(10, -44);
      ctx.lineTo(4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(-4, -50, 4, 8, -0.3, 0, Math.PI * 2);
      ctx.ellipse(4, -50, 4, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'hammer':
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-3, -44, 6, 52);
      ctx.strokeRect(-3, -44, 6, 52);
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.roundRect(-16, -60, 32, 22, 6);
      ctx.fill();
      ctx.stroke();
      break;
    case 'axe':
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(-3, -48, 6, 56);
      ctx.strokeRect(-3, -48, 6, 56);
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.moveTo(2, -46);
      ctx.quadraticCurveTo(22, -40, 20, -22);
      ctx.lineTo(2, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'lollipop':
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-2.5, -34, 5, 42);
      ctx.strokeRect(-2.5, -34, 5, 42);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(0, -44, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -44, 9, 0, Math.PI * 1.4);
      ctx.stroke();
      break;
    case 'pitchfork':
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-3, -52, 6, 60);
      ctx.strokeRect(-3, -52, 6, 60);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-12, -46);
      ctx.lineTo(-12, -68);
      ctx.lineTo(-6, -54);
      ctx.lineTo(0, -72);
      ctx.lineTo(6, -54);
      ctx.lineTo(12, -68);
      ctx.lineTo(12, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'daggers':
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(0, -34);
      ctx.lineTo(5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    default: // sword
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-9, -6, 18, 6);
      ctx.strokeRect(-9, -6, 18, 6);
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(-4, -46);
      ctx.lineTo(0, -54);
      ctx.lineTo(4, -46);
      ctx.lineTo(5, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
  }
}

function drawHedgehogMount(
  ctx: CanvasRenderingContext2D,
  x: number,
  z: number,
  y: number,
  facing: 1 | -1,
  animTime: number,
  ridden: boolean,
): void {
  if (!ridden) {
    drawShadow(ctx, x, z, 34, y);
  }
  ctx.save();
  ctx.translate(x, z - y);
  ctx.scale(facing, 1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  const bounce = Math.abs(Math.sin(animTime * 11)) * (ridden ? 4 : 2);
  ctx.translate(0, -bounce);

  // Cute stubby legs
  ctx.fillStyle = '#d9b382';
  ctx.beginPath();
  ctx.roundRect(-20, -12, 10, 14, 4);
  ctx.roundRect(10, -12, 10, 14, 4);
  ctx.fill();
  ctx.stroke();

  // Spiky brown back
  ctx.fillStyle = '#6b4226';
  ctx.beginPath();
  ctx.moveTo(-34, -18);
  ctx.lineTo(-26, -42);
  ctx.lineTo(-14, -36);
  ctx.lineTo(-8, -50);
  ctx.lineTo(4, -38);
  ctx.lineTo(14, -48);
  ctx.lineTo(22, -32);
  ctx.lineTo(30, -24);
  ctx.lineTo(24, -10);
  ctx.lineTo(-30, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft tan face/snout
  ctx.fillStyle = '#e6c89c';
  ctx.beginPath();
  ctx.ellipse(24, -20, 14, 12, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute nose & eye
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(36, -21, 4, 0, Math.PI * 2);
  ctx.arc(24, -25, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Saddle strap
  ctx.fillStyle = '#e54337';
  ctx.fillRect(-10, -34, 22, 10);
  ctx.strokeRect(-10, -34, 22, 10);

  if (!ridden) {
    ctx.scale(facing, 1);
    ctx.font = '700 12px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeText('[K] Naskoč', 0, -60);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('[K] Naskoč', 0, -60);
  }
  ctx.restore();
}

function drawPet(
  ctx: CanvasRenderingContext2D,
  pl: FighterPlayer,
  camX: number,
  time: number,
): void {
  if (!pl.petId) return;
  const pet = PET_MAP[pl.petId];
  const sx = pl.petX - camX;
  const sy = pl.petZ - pl.petY + Math.sin(time * 5 + pl.slot) * 4;
  drawPetSprite(ctx, pl.petId, pet.color, pet.accent, sx, sy, time);
}

function drawPetSprite(
  ctx: CanvasRenderingContext2D,
  id: string,
  color: string,
  accent: string,
  x: number,
  y: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const flap = Math.sin(time * 14);

  // Soft glowing aura halo behind pet so it stands out against busy scenes
  ctx.fillStyle = 'rgba(255,250,230,0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();

  const drawCuteEyes = (lx: number, rx: number, ey: number, r = 2.4, eyeColor = INK) => {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(lx, ey, r, 0, Math.PI * 2);
    ctx.arc(rx, ey, r, 0, Math.PI * 2);
    ctx.fill();
    // White specular gleam
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx - r * 0.35, ey - r * 0.35, r * 0.42, 0, Math.PI * 2);
    ctx.arc(rx - r * 0.35, ey - r * 0.35, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  };

  if (id === 'hedgehog') {
    // Spiky brown quill crown fan
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + 0.1 + (i / 6) * (Math.PI - 0.2);
      const rOut = i % 2 === 0 ? 19 : 15;
      if (i === 0) ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      else ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      if (i < 6) {
        const am = a + Math.PI / 13;
        ctx.lineTo(Math.cos(am) * 11, Math.sin(am) * 11);
      }
    }
    ctx.lineTo(14, 7);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Soft cream face
    ctx.fillStyle = '#e6c89c';
    ctx.beginPath();
    ctx.ellipse(2, 3, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute round ears
    ctx.fillStyle = '#c49b66';
    ctx.beginPath();
    ctx.arc(-8, -5, 4, 0, Math.PI * 2);
    ctx.arc(9, -6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteEyes(-2, 7, 1, 2.2);
    // Shiny nose & rosy cheek
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(-5, 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(14, 3, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'turtle') {
    // Flippers
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.ellipse(-10, 10, 5, 3.5, 0.3, 0, Math.PI * 2);
    ctx.ellipse(6, 10, 5, 3.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Domed patterned shell
    ctx.fillStyle = '#3f8f4b';
    ctx.beginPath();
    ctx.arc(-2, 4, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold shell rim & hexagons
    ctx.fillStyle = '#a3d977';
    ctx.beginPath();
    ctx.arc(-2, -1, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-16, 2, 28, 4.5);
    ctx.strokeRect(-16, 2, 28, 4.5);
    // Cute peeking head
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(14, 1, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteEyes(12, 18, -1, 2);
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(15, 4, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'owl') {
    // Feathered flapping wings
    ctx.fillStyle = '#78553a';
    ctx.beginPath();
    ctx.ellipse(-14, 1 + flap * 4, 7, 10, -0.45 + flap * 0.25, 0, Math.PI * 2);
    ctx.ellipse(14, 1 - flap * 4, 7, 10, 0.45 - flap * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Plump oval body
    ctx.fillStyle = '#9c7858';
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ear tufts
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-14, -18);
    ctx.lineTo(-4, -12);
    ctx.moveTo(10, -8);
    ctx.lineTo(14, -18);
    ctx.lineTo(4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cream speckled chest
    ctx.fillStyle = '#f6e4c1';
    ctx.beginPath();
    ctx.ellipse(0, 6, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Big wise golden eyes
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-5, -3, 5.2, 0, Math.PI * 2);
    ctx.arc(5, -3, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteEyes(-5, 5, -3, 2.5);
    // Tiny hooked orange beak
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-3, 1);
    ctx.lineTo(3, 1);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (id === 'bat') {
    // Scalloped bat wings!
    const wy = flap * 5;
    ctx.fillStyle = '#3b2452';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 7, -1);
      ctx.quadraticCurveTo(dir * 20, -14 + wy, dir * 24, -2 + wy);
      ctx.quadraticCurveTo(dir * 18, 6 + wy, dir * 13, 2 + wy * 0.5);
      ctx.quadraticCurveTo(dir * 10, 7, dir * 6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Fluffy purple body
    ctx.fillStyle = '#5b4273';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pointed ears with pink inner
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#5b4273';
      ctx.beginPath();
      ctx.moveTo(dir * 3, -9);
      ctx.lineTo(dir * 9, -20);
      ctx.lineTo(dir * 11, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(dir * 5, -10);
      ctx.lineTo(dir * 8, -16);
      ctx.lineTo(dir * 9, -8);
      ctx.closePath();
      ctx.fill();
    }
    drawCuteEyes(-4.5, 4.5, -1, 2.7, '#fde047');
    // Cute fang grin
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-2.5, 7.5);
    ctx.lineTo(-1, 4);
    ctx.moveTo(1, 4);
    ctx.lineTo(2.5, 7.5);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'penguin') {
    // Orange feet
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(-5, 13, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(5, 13, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Flippers
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(-13, 2 + flap * 2, 4.5, 8, -0.3, 0, Math.PI * 2);
    ctx.ellipse(13, 2 - flap * 2, 4.5, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tuxedo body
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Snow-white belly
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, 4, 8.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Frosty blue scarf
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-10, -2, 20, 4.5);
    ctx.strokeRect(-10, -2, 20, 4.5);
    ctx.fillRect(5, 2, 5, 8);
    ctx.strokeRect(5, 2, 5, 8);
    drawCuteEyes(-4, 4, -6, 2.2);
    // Cute orange beak
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(4, -3);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (id === 'golden_chick') {
    // Golden halo ring sparkle!
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -18, 9, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = INK;
    // Fluttering wings
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(-13, 0 + flap * 4, 7, 5, -0.35, 0, Math.PI * 2);
    ctx.ellipse(13, 0 - flap * 4, 7, 5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Fluffy round chick body
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 1, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute feather tuft crest
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-2, -12, 3.5, 0, Math.PI * 2);
    ctx.arc(3, -11, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteEyes(-4.5, 4.5, -1, 2.3);
    // Beak & blush
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-3.5, 2);
    ctx.lineTo(3.5, 2);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(-8, 4, 2, 0, Math.PI * 2);
    ctx.arc(8, 4, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'fire_fox') {
    // Swishing flame-tipped tail!
    const sway = Math.sin(time * 8) * 5;
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.quadraticCurveTo(-24, 2 + sway, -20, -10 + sway);
    ctx.quadraticCurveTo(-11, -12 + sway, -8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-19, -8 + sway, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Fluffy orange head/body
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(0, 1, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Big pointed fox ears with cream tips
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(dir * 3, -9);
      ctx.lineTo(dir * 12, -21);
      ctx.lineTo(dir * 12, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(dir * 6, -11);
      ctx.lineTo(dir * 10, -17);
      ctx.lineTo(dir * 10, -8);
      ctx.closePath();
      ctx.fill();
    }
    // White fox cheek fluff
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(0, 6, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCuteEyes(-4.5, 4.5, -1, 2.3);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'mini_dragon') {
    // Curled tail with glowing fire tip!
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.quadraticCurveTo(-22, 12, -20, -2);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-20, -4, 4.5 + Math.sin(time * 12) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute flapping dragon wings
    const wy = flap * 4.5;
    ctx.fillStyle = '#fb923c';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 7, -1);
      ctx.lineTo(dir * 21, -12 + wy);
      ctx.lineTo(dir * 18, 2 + wy);
      ctx.lineTo(dir * 9, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Round red dragon body
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, 1, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little gold horns
    ctx.fillStyle = '#facc15';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 4, -9);
      ctx.lineTo(dir * 9, -20);
      ctx.lineTo(dir * 10, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Cream snout belly
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(0, 6, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCuteEyes(-4.5, 4.5, -2, 2.5, '#fef08a');
    // Tiny nostrils
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-2, 5, 1.3, 0, Math.PI * 2);
    ctx.arc(2, 5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 3, 6, 0, Math.PI * 2);
    ctx.fill();
    drawCuteEyes(-4, 4, -2);
  }
  ctx.restore();
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: FighterEnemy,
  camX: number,
  time: number,
): void {
  const sx = e.x - camX;
  const sy = e.z - e.y;
  const s = e.boss ? 1.32 : 1;
  drawShadow(ctx, sx, e.z, e.radius * 0.95, e.y);

  ctx.save();
  ctx.translate(sx, sy);
  if (e.state === 'dead') {
    ctx.globalAlpha = Math.max(0, e.deathTimer / 0.5);
    ctx.rotate(e.facing * 1.2);
  }
  ctx.scale(e.facing * s, s);
  const bob = e.state === 'walk' ? Math.abs(Math.sin(e.animTime * 9)) * 4 : 0;
  ctx.translate(0, -bob);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  const isDevil =
    e.kind === 'imp' ||
    e.kind === 'coal_devil' ||
    e.kind === 'mechanic_devil' ||
    e.kind === 'elite_devil' ||
    e.kind === 'boss_scout' ||
    e.kind === 'boss_azazel' ||
    e.kind === 'boss_hell_king' ||
    e.kind === 'boss_hellhound';

  if (e.kind === 'boss_croc') {
    // Bone crocodile!
    ctx.fillStyle = e.flashTimer > 0 ? '#fff' : e.color;
    ctx.beginPath();
    ctx.roundRect(-42, -38, 84, 34, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.accent;
    ctx.fillRect(10, -24, 38, 12);
    ctx.strokeRect(10, -24, 38, 12);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(20, -32, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'boss_steam') {
    // Infernal steam machine!
    ctx.fillStyle = e.flashTimer > 0 ? '#fff' : '#b45309';
    ctx.beginPath();
    ctx.roundRect(-38, -76, 76, 68, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-22, -12, 16, 0, Math.PI * 2);
    ctx.arc(22, -12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-14, -56, 28, 16);
    ctx.strokeRect(-14, -56, 28, 16);
  } else if (e.kind === 'boss_hellhound') {
    // Two-headed hellhound!
    ctx.fillStyle = e.flashTimer > 0 ? '#fff' : e.color;
    ctx.beginPath();
    ctx.roundRect(-34, -44, 68, 34, 12);
    ctx.fill();
    ctx.stroke();
    for (const dy of [-52, -34]) {
      ctx.beginPath();
      ctx.arc(32, dy, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(38, dy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = e.flashTimer > 0 ? '#fff' : e.color;
    }
  } else {
    // Bone dog mount for Kostěný rytíř
    if (e.rider) {
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.roundRect(-30, -32, 60, 24, 9);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(30, -32, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.translate(0, -24);
    }

    // Legs
    const legSwing = e.state === 'walk' ? Math.sin(e.animTime * 9) * 6 : 0;
    ctx.fillStyle = isDevil ? e.color : '#d6d3c4';
    ctx.fillRect(-10 + legSwing * 0.4, -16, 8, 16);
    ctx.strokeRect(-10 + legSwing * 0.4, -16, 8, 16);
    ctx.fillRect(2 - legSwing * 0.4, -16, 8, 16);
    ctx.strokeRect(2 - legSwing * 0.4, -16, 8, 16);

    // Torso
    ctx.fillStyle = e.flashTimer > 0 ? '#ffffff' : e.color;
    ctx.beginPath();
    ctx.roundRect(-17, -46, 34, 32, 8);
    ctx.fill();
    ctx.stroke();

    // Ribcage detail for skeletons
    if (!isDevil) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -36);
      ctx.lineTo(10, -36);
      ctx.moveTo(-10, -28);
      ctx.lineTo(10, -28);
      ctx.stroke();
      ctx.lineWidth = 3;
    }

    // Devil wings for Azazel / Hell King
    if (e.kind === 'boss_azazel' || e.kind === 'boss_hell_king') {
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.moveTo(-12, -40);
      ctx.lineTo(-48, -74 + Math.sin(time * 8) * 10);
      ctx.lineTo(-30, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = e.flashTimer > 0 ? '#ffffff' : e.color;
    ctx.beginPath();
    ctx.arc(0, -58, e.boss ? 21 : 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Horns / Helmets / Hats
    if (isDevil) {
      ctx.fillStyle = e.kind === 'boss_hell_king' ? '#facc15' : '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-10, -70);
      ctx.lineTo(-20, -88);
      ctx.lineTo(-2, -72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, -70);
      ctx.lineTo(20, -88);
      ctx.lineTo(2, -72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (e.kind === 'boss_hell_king') {
        // Golden crown!
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-12, -74);
        ctx.lineTo(-10, -90);
        ctx.lineTo(0, -80);
        ctx.lineTo(10, -90);
        ctx.lineTo(12, -74);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (e.armored) {
      // Heavy iron knight helmet
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(0, -60, 20, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    } else if (e.kind === 'boss_pirate' || e.kind === 'pirate_skeleton') {
      // Pirate tricorn hat
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-24, -68);
      ctx.quadraticCurveTo(0, -92, 24, -68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.kind === 'boss_farmer') {
      // Straw hat
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(0, -70, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-13, -84, 26, 15);
      ctx.strokeRect(-13, -84, 26, 15);
    }

    // Glowing eyes
    ctx.fillStyle = isDevil ? '#facc15' : '#1e1410';
    ctx.beginPath();
    ctx.arc(-4, -58, 3.2, 0, Math.PI * 2);
    ctx.arc(7, -58, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Enemy Weapon
    ctx.save();
    ctx.translate(12, -34);
    const wAngle = e.state === 'windup' ? -1.4 : e.state === 'attack' ? 0.9 : -0.3;
    ctx.rotate(wAngle);
    drawEnemyWeapon(ctx, e.kind, e.accent);
    ctx.restore();
  }

  // Windup telegraph flash (!)
  if (e.state === 'windup') {
    ctx.fillStyle = '#ef4444';
    ctx.font = '700 22px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeText('!', 0, -92);
    ctx.fillText('!', 0, -92);
  }

  ctx.restore();

  // Elemental Status Overlays (Ice Cube / Burn / Poison)
  if (e.frozenTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(125,211,252,0.52)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3;
    const h = e.height * (e.boss ? 1.05 : 1);
    ctx.beginPath();
    ctx.roundRect(sx - e.radius * 1.1, sy - h, e.radius * 2.2, h + 6, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (e.burnTimer > 0) {
    drawSparkle(ctx, sx + Math.sin(time * 16) * 10, sy - e.height * 0.75, 10, '#fb923c');
  }
  if (e.poisonTimer > 0) {
    ctx.fillStyle = 'rgba(132,204,22,0.75)';
    ctx.beginPath();
    ctx.arc(sx + Math.cos(time * 9) * 12, sy - e.height, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Small HP bar above non-boss damaged enemies
  if (!e.boss && e.hp < e.maxHp && e.state !== 'dead') {
    const bw = 44;
    const bh = 7;
    const bx = sx - bw / 2;
    const by = sy - e.height - 26;
    ctx.fillStyle = INK;
    ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}

function drawEnemyWeapon(ctx: CanvasRenderingContext2D, kind: EnemyKind, accent: string): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  if (kind === 'skeleton_archer') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -14, 18, -1.2, 1.2);
    ctx.stroke();
  } else if (kind === 'skeleton_armored') {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(-3, -44, 6, 52);
    ctx.strokeRect(-3, -44, 6, 52);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(0, -48, 22, 24, 6);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'boss_hell_king' || kind === 'imp' || kind === 'elite_devil') {
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-2.5, -48, 5, 56);
    ctx.strokeRect(-2.5, -48, 5, 56);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-10, -44);
    ctx.lineTo(-10, -64);
    ctx.lineTo(0, -68);
    ctx.lineTo(10, -64);
    ctx.lineTo(10, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(-3, -40, 6, 44);
    ctx.strokeRect(-3, -40, 6, 44);
  }
}

function drawProjectile(
  ctx: CanvasRenderingContext2D,
  proj: Projectile,
  camX: number,
  time: number,
): void {
  const sx = proj.x - camX;
  const sy = proj.z - proj.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  if (proj.kind === 'arrow') {
    ctx.rotate(proj.vx < 0 ? Math.PI : 0);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-16, -2.5, 32, 5);
    ctx.fillStyle = '#e7e5e4';
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(24, 0);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (proj.kind === 'falling_carrot') {
    ctx.rotate(Math.PI * 0.5);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(18, 0);
    ctx.lineTo(-16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (proj.kind === 'rainbow_wave') {
    const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#ec4899'];
    colors.forEach((c, i) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius - i * 4, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    });
  } else if (proj.kind === 'plushie') {
    // Flying cute pink bunny plushie!
    ctx.rotate(time * 8);
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-4, -14, 4, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(4, -14, 4, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (proj.kind === 'poison_cloud') {
    ctx.globalAlpha = 0.68;
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(-10, 0, proj.radius * 0.65, 0, Math.PI * 2);
    ctx.arc(12, -4, proj.radius * 0.58, 0, Math.PI * 2);
    ctx.arc(0, 8, proj.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (proj.kind === 'ice') {
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Fire, ember, cannonball, snowball, lava_orb, bomb
    ctx.fillStyle = proj.color;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(-proj.radius * 0.3, -proj.radius * 0.3, proj.radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPickup(
  ctx: CanvasRenderingContext2D,
  p: WorldPickup,
  camX: number,
  time: number,
): void {
  const sx = p.x - camX;
  const bob = Math.sin(time * 5 + p.bobPhase) * 4;
  const sy = p.z - p.y - 12 + bob;
  drawShadow(ctx, sx, p.z, 14, p.y);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  if (p.kind === 'coin') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-2, -6, 4, 12);
  } else if (p.kind === 'carrot') {
    ctx.rotate(-0.4);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(10, 14);
    ctx.lineTo(8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(-2, -16, 4, 8, -0.3, 0, Math.PI * 2);
    ctx.ellipse(5, -16, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'giant_carrot') {
    // Glowing golden Giant Carrot!
    ctx.fillStyle = 'rgba(250,204,21,0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, 28 + Math.sin(time * 7) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-0.35);
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, 22);
    ctx.lineTo(14, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(-4, -24, 6, 12, -0.3, 0, Math.PI * 2);
    ctx.ellipse(8, -24, 6, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'relic') {
    ctx.fillStyle = 'rgba(250,204,21,0.4)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.relicId === 'shovel' ? '#d97706' : p.relicId === 'horn' ? '#38bdf8' : '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 13px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.relicId === 'shovel' ? 'L' : p.relicId === 'horn' ? 'R' : 'K', 0, 5);
  } else {
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle, camX: number): void {
  const sx = pt.x - camX;
  const sy = pt.z - pt.y;
  ctx.save();
  ctx.globalAlpha = Math.max(0, pt.alpha * (pt.life / pt.maxLife));
  ctx.translate(sx, sy);
  ctx.rotate(pt.rot);
  if (pt.kind === 'ring') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, pt.size * (1.8 - pt.life / pt.maxLife), 0, Math.PI * 2);
    ctx.stroke();
  } else if (pt.kind === 'star') {
    drawSparkle(ctx, 0, 0, pt.size, pt.color);
  } else if (pt.kind === 'bone') {
    ctx.fillStyle = '#f5f0e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(-pt.size, -3, pt.size * 2, 6);
    ctx.strokeRect(-pt.size, -3, pt.size * 2, 6);
  } else if (pt.kind === 'heart') {
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(-4, -2, 4, 0, Math.PI * 2);
    ctx.arc(4, -2, 4, 0, Math.PI * 2);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
    ctx.fill();
    if (pt.outline) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.4;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  viewW: number,
  viewH: number,
  time: number,
): void {
  if (biome === 'ice_mountain') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 36; i++) {
      const x = ((i * 89 + time * 52) % (viewW + 40)) - 20;
      const y = ((i * 53 + time * 102) % (viewH + 40)) - 20;
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'desert' || biome === 'lava_hell' || biome === 'dark_castle') {
    ctx.fillStyle = 'rgba(251,146,60,0.78)';
    for (let i = 0; i < 24; i++) {
      const x = ((i * 113 + Math.sin(time + i) * 34) % viewW + viewW) % viewW;
      const y = ((viewH - ((i * 61 + time * 76) % viewH)) + viewH) % viewH;
      ctx.beginPath();
      ctx.arc(x, y, 2.4 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'swamp') {
    // Glowing green swamp fireflies!
    for (let i = 0; i < 16; i++) {
      const x = ((i * 149 + Math.sin(time * 0.9 + i) * 45) % viewW + viewW) % viewW;
      const y = 260 + ((i * 43 + Math.cos(time * 1.3 + i) * 30) % 340);
      const alpha = 0.35 + Math.abs(Math.sin(time * 3 + i)) * 0.6;
      ctx.fillStyle = `rgba(190,242,100,${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'forest') {
    // Drifting sunlit leaves
    ctx.fillStyle = 'rgba(134,239,172,0.72)';
    for (let i = 0; i < 14; i++) {
      const x = ((i * 121 + time * 26 + Math.sin(time + i) * 20) % viewW + viewW) % viewW;
      const y = ((i * 67 + time * 42) % viewH + viewH) % viewH;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (biome === 'graveyard') {
    // Drifting spooky mist bands near the ground
    ctx.fillStyle = 'rgba(148,163,184,0.14)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 340 - time * 22) % (viewW + 320) + (viewW + 320)) % (viewW + 320) - 160;
      ctx.beginPath();
      ctx.ellipse(x, LANE_MIN_Z + 12 + (i % 2) * 26, 150, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'arena') {
    // Festive floating confetti!
    const colors = ['#facc15', '#e54337', '#38bdf8', '#22c55e', '#f472b6'];
    for (let i = 0; i < 20; i++) {
      const x = ((i * 97 + Math.sin(time * 2 + i) * 24) % viewW + viewW) % viewW;
      const y = ((i * 59 + time * 55) % viewH + viewH) % viewH;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, 6, 4);
    }
  } else if (biome === 'coral') {
    // Sunlit drifting sea bubbles
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      const x = ((i * 115 + Math.sin(time * 1.4 + i) * 26) % viewW + viewW) % viewW;
      const y = ((viewH - ((i * 67 + time * 36) % viewH)) + viewH) % viewH;
      ctx.beginPath();
      ctx.arc(x, y, 4 + (i % 4), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (biome === 'mushroom') {
    // Floating lilac & pink glowing spores
    for (let i = 0; i < 20; i++) {
      const x = ((i * 131 + Math.sin(time + i) * 32) % viewW + viewW) % viewW;
      const y = ((viewH - ((i * 53 + time * 26) % viewH)) + viewH) % viewH;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(240,171,252,0.75)' : 'rgba(134,239,172,0.6)';
      ctx.beginPath();
      ctx.arc(x, y, 3.2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'crystal_cave') {
    // Sparkling cyan diamond glints
    for (let i = 0; i < 18; i++) {
      const x = ((i * 109 + Math.sin(time * 0.6 + i) * 14) % viewW + viewW) % viewW;
      const y = ((i * 71 + Math.cos(time * 0.8 + i) * 14) % viewH + viewH) % viewH;
      const pulse = 0.25 + Math.abs(Math.sin(time * 3.5 + i)) * 0.7;
      ctx.fillStyle = `rgba(165,243,252,${pulse})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'sky_clouds') {
    // Drifting white feather/cloud puffs
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    for (let i = 0; i < 12; i++) {
      const x = ((i * 160 + time * 42) % (viewW + 40)) - 20;
      const y = 120 + ((i * 59) % (viewH - 160)) + Math.sin(time * 2 + i) * 12;
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'candy') {
    // Sweet drifting pastel sparkles & sprinkles
    const colors = ['#f472b6', '#facc15', '#38bdf8', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      const x = ((i * 103 + Math.sin(time * 1.5 + i) * 28) % viewW + viewW) % viewW;
      const y = ((i * 61 + time * 40) % viewH + viewH) % viewH;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
