/* Procedural high-resolution Indian truck art & world textures (Canvas2D -> THREE.CanvasTexture) */
(function () {
  'use strict';

  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rr = Math.min(Number(r) || 0, w / 2, h / 2);
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
      return this;
    };
  }

  const THEMES = {
    vermilion: {
      id: 'vermilion',
      name: 'Raja Vermilion',
      company: 'SHREE GANESH ROADLINES',
      shortLine: 'ALL INDIA PERMIT',
      plate: 'MH 12 TR 4082',
      primary: '#C62828',
      primaryDark: '#7F0000',
      secondary: '#FFC107',
      accent: '#1B8A5A',
      accentAlt: '#E65100',
      cream: '#FFF7DF',
      border: '#FFD54F',
      curtain: '#C62828',
      quilt: '#00897B',
      wheelHub: '#FFC107',
      bodyWood: '#A62424'
    },
    emerald: {
      id: 'emerald',
      name: 'Mayur Emerald',
      company: 'MAYUR EXPRESS LINES',
      shortLine: 'NATIONAL PERMIT',
      plate: 'KA 01 AG 7749',
      primary: '#00695C',
      primaryDark: '#003D33',
      secondary: '#FFB300',
      accent: '#D81B60',
      accentAlt: '#00ACC1',
      cream: '#FFF8E1',
      border: '#FFD54F',
      curtain: '#D81B60',
      quilt: '#F4511E',
      wheelHub: '#00ACC1',
      bodyWood: '#005A4F'
    },
    saffron: {
      id: 'saffron',
      name: 'Surya Saffron',
      company: 'SURYA DECCAN CARRIERS',
      shortLine: 'EXPRESS CARGO',
      plate: 'RJ 14 GC 5591',
      primary: '#E65100',
      primaryDark: '#9A2E00',
      secondary: '#1565C0',
      accent: '#2E7D32',
      accentAlt: '#FFD600',
      cream: '#FFFDF5',
      border: '#FFE082',
      curtain: '#1565C0',
      quilt: '#C62828',
      wheelHub: '#FFD600',
      bodyWood: '#C94700'
    },
    royal_indigo: {
      id: 'royal_indigo',
      name: 'Royal Indigo',
      company: 'DECCAN ROYAL FLEET',
      shortLine: 'SUPER FAST PERMIT',
      plate: 'MH 14 RX 9001',
      primary: '#1A237E',
      primaryDark: '#0D134B',
      secondary: '#FFD54F',
      accent: '#E91E63',
      accentAlt: '#26C6DA',
      cream: '#FFF8E7',
      border: '#FFD54F',
      curtain: '#E91E63',
      quilt: '#283593',
      wheelHub: '#FFD54F',
      bodyWood: '#161E6B'
    },
    marigold_gold: {
      id: 'marigold_gold',
      name: 'Marigold Gold',
      company: 'SHREE MARIGOLD CARGO',
      shortLine: 'ALL INDIA KING',
      plate: 'GJ 01 MG 3312',
      primary: '#F9A825',
      primaryDark: '#B87200',
      secondary: '#B71C1C',
      accent: '#00695C',
      accentAlt: '#E65100',
      cream: '#FFFDF0',
      border: '#B71C1C',
      curtain: '#B71C1C',
      quilt: '#00695C',
      wheelHub: '#B71C1C',
      bodyWood: '#D98E0E'
    },
    peacock_violet: {
      id: 'peacock_violet',
      name: 'Peacock Violet',
      company: 'MAHARAJA EXPRESS',
      shortLine: 'PREMIUM HIGHWAY',
      plate: 'DL 01 MH 7777',
      primary: '#4A148C',
      primaryDark: '#26064E',
      secondary: '#00E5FF',
      accent: '#FF6D00',
      accentAlt: '#FFD600',
      cream: '#F9F4FF',
      border: '#00E5FF',
      curtain: '#FF6D00',
      quilt: '#00838F',
      wheelHub: '#00E5FF',
      bodyWood: '#3B0F70'
    }
  };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { canvas: c, ctx: c.getContext('2d') };
  }

  function toTexture(canvas, repeatX, repeatY) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.needsUpdate = true;
    return tex;
  }

  function drawLotus(ctx, cx, cy, r, petalColor, centerColor) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.2);
      ctx.quadraticCurveTo(r * 0.35, -r * 0.55, 0, -r);
      ctx.quadraticCurveTo(-r * 0.35, -r * 0.55, 0, -r * 0.2);
      ctx.fillStyle = i % 2 === 0 ? petalColor : '#FFEB3B';
      ctx.fill();
      ctx.strokeStyle = '#3E1B00';
      ctx.lineWidth = Math.max(1.5, r * 0.05);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = centerColor || '#FF5722';
    ctx.fill();
    ctx.strokeStyle = '#FFF7DF';
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.stroke();
    ctx.restore();
  }

  function drawMarigoldGarland(ctx, x1, y, x2, sag, beads) {
    ctx.save();
    for (let i = 0; i <= beads; i++) {
      const t = i / beads;
      const bx = x1 + (x2 - x1) * t;
      const by = y + Math.sin(t * Math.PI) * sag;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? '#FF6F00' : (i % 3 === 1 ? '#FFD600' : '#43A047');
      ctx.fill();
      ctx.strokeStyle = '#4E342E';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* Stylized hand-painted peacock motif */
  function drawPeacock(ctx, cx, cy, s, flipX) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flipX ? -s : s, s);

    // Tail fan feathers
    for (let i = -3; i <= 3; i++) {
      const ang = -0.95 + i * 0.24;
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(-10, -25, 0, -58);
      ctx.quadraticCurveTo(10, -25, 0, 12);
      ctx.fillStyle = '#00897B';
      ctx.fill();
      ctx.strokeStyle = '#FFD54F';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Feather eye
      ctx.beginPath();
      ctx.ellipse(0, -47, 5, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1565C0';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -47, 2.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD600';
      ctx.fill();
      ctx.restore();
    }

    // Body & graceful neck
    ctx.beginPath();
    ctx.ellipse(10, 10, 16, 11, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#0277BD';
    ctx.fill();
    ctx.strokeStyle = '#FFF8E1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.quadraticCurveTo(28, -12, 24, -26);
    ctx.quadraticCurveTo(30, -27, 30, -20);
    ctx.quadraticCurveTo(33, -4, 21, 10);
    ctx.closePath();
    ctx.fillStyle = '#01579B';
    ctx.fill();

    // Head + crown tuft + beak
    ctx.beginPath();
    ctx.arc(25, -26, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0288D1';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(31, -27);
    ctx.lineTo(39, -24);
    ctx.lineTo(31, -22);
    ctx.closePath();
    ctx.fillStyle = '#FFC107';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(27, -27, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    // Crest
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.moveTo(23, -32);
      ctx.lineTo(20 + c * 4, -40);
      ctx.strokeStyle = '#FFD54F';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(20 + c * 4, -41, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#00E676';
      ctx.fill();
    }
    ctx.restore();
  }

  /* Stylized galloping painted horse motif */
  function drawHorse(ctx, cx, cy, s, flipX) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flipX ? -s : s, s);

    // Decorative halo oval behind horse
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 28, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1B5E20';
    ctx.fill();
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Galloping horse silhouette
    ctx.fillStyle = '#FFF8E1';
    ctx.strokeStyle = '#5D1900';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, 4);
    ctx.quadraticCurveTo(-8, -8, 12, -5); // back
    ctx.quadraticCurveTo(22, -20, 29, -18); // neck
    ctx.lineTo(35, -13); // snout
    ctx.lineTo(30, -9); // jaw
    ctx.quadraticCurveTo(24, -10, 20, 0); // chest
    ctx.lineTo(28, 12); // front leg
    ctx.lineTo(23, 15);
    ctx.lineTo(14, 6);
    ctx.quadraticCurveTo(0, 11, -12, 8); // belly
    ctx.lineTo(-24, 18); // hind leg
    ctx.lineTo(-29, 14);
    ctx.lineTo(-20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail flowing
    ctx.beginPath();
    ctx.moveTo(-20, 2);
    ctx.quadraticCurveTo(-36, -6, -34, 8);
    ctx.quadraticCurveTo(-28, 4, -20, 5);
    ctx.fillStyle = '#FFD54F';
    ctx.fill();

    // Decorative red saddle cloth
    ctx.beginPath();
    ctx.rect(-7, -5, 16, 9);
    ctx.fillStyle = '#D32F2F';
    ctx.fill();
    ctx.strokeStyle = '#FFD54F';
    ctx.stroke();
    ctx.restore();
  }

  /* Respectful stylized deity medallion (ornate golden crown, sunburst, lotus & auspicious tilted Tilak/Om aura) */
  function drawDeityMedallion(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);

    // Radiating sunburst rays
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 8);
      ctx.beginPath();
      ctx.moveTo(-4, -r * 0.45);
      ctx.lineTo(0, -r * 1.15);
      ctx.lineTo(4, -r * 0.45);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#FFD54F' : '#FF8F00';
      ctx.fill();
      ctx.restore();
    }

    // Ornate circular frame
    const grd = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r * 0.88);
    grd.addColorStop(0, '#FFF59D');
    grd.addColorStop(0.55, '#FF9800');
    grd.addColorStop(1, '#B71C1C');
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFE082';
    ctx.stroke();

    // Inner lotus throne
    drawLotus(ctx, 0, r * 0.42, r * 0.45, '#E91E63', '#FFD600');

    // Stylized serene deity portrait silhouette (golden halo, mukut crown, eyes/tilak)
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#FFE0B2';
    ctx.fill();
    ctx.strokeStyle = '#BF360C';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Ornate Mukut (crown)
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, -r * 0.24);
    ctx.lineTo(-r * 0.18, -r * 0.56);
    ctx.lineTo(0, -r * 0.7);
    ctx.lineTo(r * 0.18, -r * 0.56);
    ctx.lineTo(r * 0.28, -r * 0.24);
    ctx.closePath();
    ctx.fillStyle = '#FFD600';
    ctx.fill();
    ctx.strokeStyle = '#E65100';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crown jewel
    ctx.beginPath();
    ctx.arc(0, -r * 0.45, r * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = '#D50000';
    ctx.fill();

    // Sacred forehead tilak
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.04, r * 0.08, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#C62828';
    ctx.fill();

    // Serene closed/half-smiling eyes
    ctx.strokeStyle = '#4E342E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-r * 0.12, -r * 0.06, r * 0.06, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.12, -r * 0.06, r * 0.06, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Garland necklace
    drawMarigoldGarland(ctx, -r * 0.34, r * 0.18, r * 0.34, r * 0.18, 7);
    ctx.restore();
  }

  function drawCheckeredBorder(ctx, x, y, w, h, step, c1, c2) {
    const cols = Math.ceil(w / step);
    const rows = Math.ceil(h / step);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? c1 : c2;
        ctx.fillRect(x + c * step, y + r * step, Math.min(step, w - c * step), Math.min(step, h - r * step));
      }
    }
  }

  function buildCrownTexture(theme) {
    const { canvas, ctx } = makeCanvas(1024, 384);
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, theme.primaryDark);
    g.addColorStop(0.5, theme.primary);
    g.addColorStop(1, theme.accentAlt);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 384);

    // Ornate golden arch bands
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 356);
    drawCheckeredBorder(ctx, 24, 24, 976, 22, 22, theme.secondary, theme.accent);
    drawCheckeredBorder(ctx, 24, 338, 976, 22, 22, theme.secondary, theme.accent);

    // Side lotus swirls
    drawLotus(ctx, 130, 195, 58, theme.accent, theme.secondary);
    drawLotus(ctx, 894, 195, 58, theme.accent, theme.secondary);
    drawPeacock(ctx, 235, 220, 1.0, false);
    drawPeacock(ctx, 789, 220, 1.0, true);

    // Center Deity Medallion
    drawDeityMedallion(ctx, 512, 128, 72);

    // Banner Ribbon for Transport Company Name
    ctx.save();
    ctx.fillStyle = theme.cream;
    ctx.strokeStyle = theme.primaryDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(140, 228, 744, 72, 22);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#3E0A00';
    ctx.lineWidth = 5;
    ctx.strokeText(theme.company, 512, 265);
    ctx.fillStyle = theme.primary;
    ctx.fillText(theme.company, 512, 265);
    ctx.restore();

    // Sub-line
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.cream;
    ctx.fillText('★  ' + theme.shortLine + '  ★  SHUBH LABH  ★', 512, 318);

    // Festive marigold garland across the top corners
    drawMarigoldGarland(ctx, 40, 56, 380, 40, 14);
    drawMarigoldGarland(ctx, 644, 56, 984, 40, 14);

    return toTexture(canvas);
  }

  function buildFrontCabTexture(theme) {
    const { canvas, ctx } = makeCanvas(512, 512);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(0, 0, 512, 512);

    // Diagonal bright yellow and green folk art chevrons
    ctx.fillStyle = theme.secondary;
    ctx.fillRect(0, 0, 512, 46);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 46, 512, 28);
    drawCheckeredBorder(ctx, 0, 74, 512, 18, 18, theme.cream, theme.primaryDark);

    // Lower painted panel
    ctx.fillStyle = theme.secondary;
    ctx.beginPath();
    ctx.roundRect(24, 240, 464, 240, 16);
    ctx.fill();
    ctx.strokeStyle = theme.primaryDark;
    ctx.lineWidth = 8;
    ctx.stroke();

    // Bold inner green arch
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.roundRect(42, 260, 428, 200, 12);
    ctx.fill();

    // Center lotus badge
    drawLotus(ctx, 256, 360, 52, '#E91E63', '#FFD600');
    drawPeacock(ctx, 118, 370, 0.85, false);
    drawPeacock(ctx, 394, 370, 0.85, true);

    // Side lotus accents
    ctx.font = '900 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.cream;
    ctx.strokeStyle = '#3E1B00';
    ctx.lineWidth = 4;
    ctx.strokeText('SHUBH', 100, 294);
    ctx.fillText('SHUBH', 100, 294);
    ctx.strokeText('LABH', 412, 294);
    ctx.fillText('LABH', 412, 294);

    // Grille slats center framing
    drawCheckeredBorder(ctx, 24, 480, 464, 20, 20, theme.cream, theme.primaryDark);

    return toTexture(canvas);
  }

  function buildDoorSideTexture(theme) {
    const { canvas, ctx } = makeCanvas(512, 512);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(0, 0, 512, 512);

    // Green & yellow traditional painted bands
    ctx.fillStyle = theme.secondary;
    ctx.fillRect(0, 240, 512, 210);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 285, 512, 130);

    // Decorative border
    drawCheckeredBorder(ctx, 0, 224, 512, 18, 18, theme.cream, theme.primaryDark);
    drawCheckeredBorder(ctx, 0, 448, 512, 18, 18, theme.cream, theme.primaryDark);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 250, 476, 190);

    // Floral lotus corners
    drawLotus(ctx, 74, 350, 38, theme.primary, theme.secondary);
    drawLotus(ctx, 438, 350, 38, theme.primary, theme.secondary);

    // Hand-painted horse & peacock medallions
    drawHorse(ctx, 256, 350, 1.45, false);

    // Ornate badge text at bottom
    ctx.fillStyle = theme.cream;
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ALL INDIA PERMIT', 256, 492);

    // Upper window frame surround border
    drawMarigoldGarland(ctx, 30, 28, 482, 24, 15);

    return toTexture(canvas);
  }

  function buildCargoSideTexture(theme) {
    const { canvas, ctx } = makeCanvas(1024, 512);
    ctx.fillStyle = theme.bodyWood;
    ctx.fillRect(0, 0, 1024, 512);

    // Vertical slat ribs
    for (let x = 0; x < 1024; x += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, 0, 6, 512);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 6, 0, 4, 512);
    }

    // Top & bottom bold borders
    ctx.fillStyle = theme.secondary;
    ctx.fillRect(0, 0, 1024, 62);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 422, 1024, 90);
    drawCheckeredBorder(ctx, 0, 62, 1024, 24, 24, theme.cream, theme.primaryDark);
    drawCheckeredBorder(ctx, 0, 398, 1024, 24, 24, theme.cream, theme.primaryDark);

    // Three ornate arched truck-art panels
    const panelX = [170, 512, 854];
    for (let i = 0; i < 3; i++) {
      const px = panelX[i];
      ctx.fillStyle = i === 1 ? theme.secondary : theme.accent;
      ctx.beginPath();
      ctx.roundRect(px - 146, 108, 292, 266, 26);
      ctx.fill();
      ctx.strokeStyle = theme.cream;
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.strokeStyle = theme.primaryDark;
      ctx.lineWidth = 3;
      ctx.strokeRect(px - 134, 120, 268, 242);
    }

    // Left panel: Peacock
    drawPeacock(ctx, 160, 262, 1.95, false);
    // Right panel: Galloping Horse
    drawHorse(ctx, 854, 242, 2.25, true);
    // Center panel: Giant lotus & company lettering
    drawLotus(ctx, 512, 198, 66, theme.primary, '#FFEB3B');
    ctx.font = '900 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.primaryDark;
    ctx.fillText('GOODS CARRIER', 512, 306);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = theme.accent;
    ctx.fillText(theme.shortLine, 512, 344);

    // Bottom reflective hazard stripe strip
    for (let x = 0; x < 1024; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#D50000' : '#FFFFFF';
      ctx.fillRect(x, 474, 48, 24);
    }

    ctx.font = '900 36px Georgia, serif';
    ctx.fillStyle = theme.primaryDark;
    ctx.textAlign = 'center';
    ctx.fillText(theme.company, 512, 42);

    // Marigold festoon across top panel
    drawMarigoldGarland(ctx, 40, 96, 320, 32, 11);
    drawMarigoldGarland(ctx, 704, 96, 984, 32, 11);

    return toTexture(canvas);
  }

  function buildRearPanelTexture(theme) {
    const { canvas, ctx } = makeCanvas(768, 768);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(0, 0, 768, 768);

    // Bold bright frame bands (yellow + green + checkered)
    ctx.fillStyle = theme.secondary;
    ctx.fillRect(16, 16, 736, 736);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(38, 38, 692, 692);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(60, 60, 648, 648);
    drawCheckeredBorder(ctx, 60, 60, 648, 24, 24, theme.cream, theme.primaryDark);
    drawCheckeredBorder(ctx, 60, 684, 648, 24, 24, theme.cream, theme.primaryDark);

    // Top banner: KEEP DISTANCE / BLOW HORN
    ctx.fillStyle = theme.cream;
    ctx.beginPath();
    ctx.roundRect(96, 102, 576, 62, 18);
    ctx.fill();
    ctx.strokeStyle = theme.primaryDark;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.font = '900 34px Georgia, serif';
    ctx.fillStyle = theme.primaryDark;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★  ALL INDIA PERMIT  ★', 384, 134);

    // Iconic "HORN OK PLEASE" section
    ctx.save();
    ctx.fillStyle = theme.secondary;
    ctx.beginPath();
    ctx.roundRect(84, 188, 600, 198, 24);
    ctx.fill();
    ctx.strokeStyle = '#3E1B00';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Left: HORN
    ctx.font = '900 72px Impact, sans-serif';
    ctx.fillStyle = '#B71C1C';
    ctx.strokeStyle = '#FFF8E1';
    ctx.lineWidth = 6;
    ctx.strokeText('HORN', 194, 278);
    ctx.fillText('HORN', 194, 278);

    // Center: Glowing lotus crest + OK
    drawLotus(ctx, 384, 246, 54, '#E91E63', '#FFEB3B');
    ctx.font = '900 66px Impact, sans-serif';
    ctx.strokeStyle = '#3E1B00';
    ctx.lineWidth = 7;
    ctx.strokeText('OK', 384, 294);
    ctx.fillStyle = '#00E676';
    ctx.fillText('OK', 384, 294);

    // Right: PLEASE
    ctx.font = '900 58px Impact, sans-serif';
    ctx.strokeStyle = '#FFF8E1';
    ctx.lineWidth = 6;
    ctx.strokeText('PLEASE', 576, 278);
    ctx.fillStyle = '#0D47A1';
    ctx.fillText('PLEASE', 576, 278);

    // Decorative peacocks flanking below HORN OK PLEASE
    drawPeacock(ctx, 180, 355, 0.72, false);
    drawPeacock(ctx, 588, 355, 0.72, true);
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = '#3E1B00';
    ctx.fillText('WAIT FOR SIDE', 384, 352);
    ctx.restore();

    // Middle art row: galloping horse + lotus + speed limit roundel
    drawHorse(ctx, 198, 466, 1.35, false);
    drawLotus(ctx, 384, 466, 48, theme.secondary, theme.accent);
    // Speed circle
    ctx.beginPath();
    ctx.arc(574, 466, 54, 0, Math.PI * 2);
    ctx.fillStyle = theme.cream;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#C62828';
    ctx.stroke();
    ctx.font = '900 38px sans-serif';
    ctx.fillStyle = '#1A1A1A';
    ctx.fillText('60', 574, 458);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('KM/H', 574, 490);

    // Mandatory text: "USE DIPPER AT NIGHT"
    ctx.save();
    ctx.fillStyle = '#101820';
    ctx.beginPath();
    ctx.roundRect(86, 546, 596, 68, 12);
    ctx.fill();
    ctx.strokeStyle = '#FFD600';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.font = '900 40px Impact, sans-serif';
    ctx.fillStyle = '#FFD600';
    ctx.fillText('USE DIPPER AT NIGHT', 384, 581);
    ctx.restore();

    // Commercial yellow license plate + reflectors
    ctx.fillStyle = '#FFC107';
    ctx.fillRect(244, 626, 280, 48);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 4;
    ctx.strokeRect(244, 626, 280, 48);
    ctx.font = '900 30px monospace';
    ctx.fillStyle = '#111111';
    ctx.fillText(theme.plate, 384, 651);

    // Corner red warning stripes
    ctx.fillStyle = '#D50000';
    ctx.fillRect(88, 634, 130, 32);
    ctx.fillRect(550, 634, 130, 32);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(96 + i * 32, 634, 14, 32);
      ctx.fillRect(558 + i * 32, 634, 14, 32);
    }

    return toTexture(canvas);
  }

  function buildDeityCardTexture(variant) {
    const { canvas, ctx } = makeCanvas(256, 320);
    ctx.fillStyle = variant === 0 ? '#7F0000' : '#004D40';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 306);
    drawDeityMedallion(ctx, 128, 148, 84);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFE082';
    ctx.fillText(variant === 0 ? 'SHUBH LABH' : 'JAI HIND', 128, 284);
    return toTexture(canvas);
  }

  function buildWheelHubTexture(theme) {
    const { canvas, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#1C1E22';
    ctx.fillRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fillStyle = '#26292E';
    ctx.fill();
    // Painted Indian truck rim
    ctx.beginPath();
    ctx.arc(128, 128, 76, 0, Math.PI * 2);
    ctx.fillStyle = theme.wheelHub;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = theme.primary;
    ctx.stroke();

    // Swirl petals on hubcap so rotation reads super clearly!
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.arc(0, -40, 14, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? theme.primary : theme.accent;
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(128, 128, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#333';
    ctx.fill();
    return toTexture(canvas);
  }

  function buildRoadTexture() {
    const { canvas, ctx } = makeCanvas(512, 1024);
    // Warm weathered Indian asphalt
    ctx.fillStyle = '#33363B';
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle aggregate grain
    for (let i = 0; i < 2800; i++) {
      const gx = Math.random() * 512;
      const gy = Math.random() * 1024;
      const shade = 38 + Math.floor(Math.random() * 32);
      ctx.fillStyle = `rgb(${shade},${shade},${shade + 2})`;
      ctx.fillRect(gx, gy, 3, 3);
    }

    // Tyre wear tracks in lanes
    ctx.fillStyle = 'rgba(18,18,22,0.34)';
    ctx.fillRect(88, 0, 38, 1024);
    ctx.fillRect(156, 0, 38, 1024);
    ctx.fillRect(318, 0, 38, 1024);
    ctx.fillRect(386, 0, 38, 1024);

    // White solid edge lines
    ctx.fillStyle = '#EFECE0';
    ctx.fillRect(18, 0, 10, 1024);
    ctx.fillRect(484, 0, 10, 1024);

    // Dashed yellow center median line
    ctx.fillStyle = '#FFCA28';
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillRect(249, y + 18, 14, 72);
    }

    // Subtle lane divider dashes
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillRect(136, y + 36, 6, 48);
      ctx.fillRect(370, y + 36, 6, 48);
    }

    return toTexture(canvas, 1, 1);
  }

  function buildSignTexture(line1, line2, bgHex, textHex) {
    const { canvas, ctx } = makeCanvas(512, 160);
    ctx.fillStyle = bgHex || '#1B5E20';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = textHex || '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = textHex || '#FFFFFF';
    ctx.fillText(line1, 256, 68);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#FFD54F';
    ctx.fillText(line2, 256, 120);
    return toTexture(canvas);
  }

  function buildQuiltTexture(theme) {
    const { canvas, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = theme.quilt;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        drawLotus(ctx, x + 32, y + 32, 22, theme.secondary, '#FFF8E1');
      }
    }
    return toTexture(canvas, 2, 1);
  }

  window.TruckTextures = {
    THEMES,
    buildThemeSet: function (themeId) {
      const theme = THEMES[themeId] || THEMES.vermilion;
      return {
        theme,
        crown: buildCrownTexture(theme),
        frontCab: buildFrontCabTexture(theme),
        doorSide: buildDoorSideTexture(theme),
        cargoSide: buildCargoSideTexture(theme),
        rearPanel: buildRearPanelTexture(theme),
        wheelHub: buildWheelHubTexture(theme),
        quilt: buildQuiltTexture(theme),
        deity0: buildDeityCardTexture(0),
        deity1: buildDeityCardTexture(1)
      };
    },
    buildRoadTexture,
    buildSignTexture
  };
})();
