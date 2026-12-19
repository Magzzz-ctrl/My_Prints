/**
 * Dynamic T-shirt silhouette renderer supporting any color hex (Black, White, Blue, Red, Brown, etc.),
 * Regular vs Oversized fit, and Front vs Back views on HTML5 Canvas.
 */
export const SHIRT_TEMPLATES = {
  black: {
    key: 'black',
    label: 'Black T-Shirt',
    fill: '#111115',
    stroke: '#27272a',
    collarFill: '#09090b',
    shade: 'rgba(255,255,255,0.06)',
    sleeveWidth: 86,
    torsoWidth: 230,
  },
  white: {
    key: 'white',
    label: 'White T-Shirt',
    fill: '#f8fafc',
    stroke: '#cbd5e1',
    collarFill: '#e2e8f0',
    shade: 'rgba(15,23,42,0.06)',
    sleeveWidth: 86,
    torsoWidth: 230,
  },
  oversized: {
    key: 'oversized',
    label: 'Oversized T-Shirt',
    fill: '#1e293b',
    stroke: '#334155',
    collarFill: '#0f172a',
    shade: 'rgba(255,255,255,0.07)',
    sleeveWidth: 108,
    torsoWidth: 266,
  },
};

export function isLightHex(hex = '#09090b') {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

function shadeHex(hex = '#09090b', amount = -25) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#18181b';
  const clamp = (n) => Math.max(0, Math.min(255, n));
  const r = clamp(parseInt(clean.slice(0, 2), 16) + amount);
  const g = clamp(parseInt(clean.slice(2, 4), 16) + amount);
  const b = clamp(parseInt(clean.slice(4, 6), 16) + amount);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function drawShirtOnCanvas(
  ctx,
  width,
  height,
  templateKey = 'black',
  colorHex = '',
  side = 'front'
) {
  const tpl = SHIRT_TEMPLATES[templateKey] || SHIRT_TEMPLATES.black;
  const fillHex = colorHex || tpl.fill;
  const light = isLightHex(fillHex);
  const strokeHex = light ? shadeHex(fillHex, -45) : shadeHex(fillHex, 32);
  const collarHex = light ? shadeHex(fillHex, -28) : shadeHex(fillHex, -20);
  const foldShade = light ? 'rgba(15,23,42,0.07)' : 'rgba(255,255,255,0.08)';

  const cx = width / 2;
  const topY = 42;
  const halfTorso = tpl.torsoWidth / 2;
  const sleeveOut = halfTorso + tpl.sleeveWidth;
  const bodyBottom = height - 40;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Studio backdrop (high contrast against any garment color)
  const grad = ctx.createRadialGradient(cx, height / 2, 30, cx, height / 2, width * 0.65);
  grad.addColorStop(0, light ? '#cbd5e1' : '#18181b');
  grad.addColorStop(1, light ? '#e2e8f0' : '#09090b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Garment path
  ctx.beginPath();
  ctx.moveTo(cx - 52, topY);
  // Left shoulder to left sleeve
  ctx.lineTo(cx - halfTorso, topY + 18);
  ctx.lineTo(cx - sleeveOut, topY + 95);
  ctx.lineTo(cx - sleeveOut + 26, topY + 168);
  ctx.lineTo(cx - halfTorso, topY + 145);
  // Left torso down to hem
  ctx.lineTo(cx - halfTorso + (templateKey === 'oversized' ? 0 : 8), bodyBottom);
  ctx.lineTo(cx + halfTorso - (templateKey === 'oversized' ? 0 : 8), bodyBottom);
  // Right torso up to right sleeve
  ctx.lineTo(cx + halfTorso, topY + 145);
  ctx.lineTo(cx + sleeveOut - 26, topY + 168);
  ctx.lineTo(cx + sleeveOut, topY + 95);
  ctx.lineTo(cx + halfTorso, topY + 18);
  ctx.lineTo(cx + 52, topY);

  // Front dips deeper; Back neck sits higher
  const neckDip = side === 'back' ? 16 : 42;
  ctx.quadraticCurveTo(cx, topY + neckDip, cx - 52, topY);
  ctx.closePath();

  ctx.fillStyle = fillHex;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = strokeHex;
  ctx.stroke();

  // Collar rib shadow
  ctx.beginPath();
  ctx.moveTo(cx - 52, topY);
  ctx.quadraticCurveTo(cx, topY + neckDip, cx + 52, topY);
  ctx.quadraticCurveTo(cx, topY + (side === 'back' ? 7 : 26), cx - 52, topY);
  ctx.fillStyle = collarHex;
  ctx.fill();

  // Back shoulder seam / tag stitch detail on Back View
  if (side === 'back') {
    ctx.strokeStyle = foldShade;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - halfTorso + 16, topY + 34);
    ctx.lineTo(cx + halfTorso - 16, topY + 34);
    ctx.stroke();
  }

  // Subtle fabric fold lines
  ctx.strokeStyle = foldShade;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfTorso + 22, topY + 145);
  ctx.lineTo(cx - halfTorso + 28, bodyBottom - 16);
  ctx.moveTo(cx + halfTorso - 22, topY + 145);
  ctx.lineTo(cx + halfTorso - 28, bodyBottom - 16);
  ctx.stroke();

  // Print zone guide dashed box (Back print zone sits slightly higher & wider)
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = light ? 'rgba(30,41,59,0.35)' : 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  if (side === 'back') {
    ctx.strokeRect(cx - 102, topY + 62, 204, 245);
  } else {
    ctx.strokeRect(cx - 95, topY + 86, 190, 225);
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawFullShirtDesign(
  ctx,
  width,
  height,
  {
    shirtTemplate = 'black',
    colorHex = '#09090b',
    side = 'front',
    artworkImg = null,
    sideState = {},
  }
) {
  drawShirtOnCanvas(ctx, width, height, shirtTemplate, colorHex, side);

  const placement = sideState.placement || { x: 0, y: -15, scale: 1, rotation: 0 };
  const cx = width / 2 + placement.x;
  const cy = (side === 'back' ? height / 2 - 28 : height / 2 - 20) + placement.y;

  if (
    sideState.localPreviewSrc &&
    artworkImg &&
    artworkImg.complete &&
    artworkImg.naturalWidth > 0
  ) {
    const baseWidth = 140 * placement.scale;
    const aspect = artworkImg.naturalHeight / artworkImg.naturalWidth;
    const drawW = baseWidth;
    const drawH = baseWidth * aspect;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((placement.rotation * Math.PI) / 180);
    ctx.drawImage(artworkImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  if (sideState.selectedBadge) {
    ctx.save();
    ctx.translate(cx, cy - (sideState.customText ? 20 : 0));
    ctx.scale(placement.scale, placement.scale);
    ctx.fillStyle = sideState.selectedBadge.color;
    ctx.font = '800 44px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sideState.selectedBadge.symbol, 0, -6);

    ctx.fillStyle = isLightHex(colorHex) ? '#0f172a' : '#e2e8f0';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.fillText(sideState.selectedBadge.subtitle, 0, 26);
    ctx.restore();
  }

  if (sideState.customText?.trim()) {
    ctx.save();
    ctx.translate(cx, cy + (sideState.selectedBadge ? 34 : 0));
    ctx.scale(placement.scale, placement.scale);
    ctx.fillStyle = sideState.textColor || '#f8fafc';
    ctx.font = '800 20px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sideState.customText.trim().slice(0, 24), 0, 0);
    ctx.restore();
  }
}

export function renderShirtPreviewDataUrl(options, width = 420, height = 480) {
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  drawFullShirtDesign(ctx, width, height, options);
  return offscreen.toDataURL('image/png');
}

export function renderShirtPreviewBlob(options, width = 420, height = 480) {
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  drawFullShirtDesign(ctx, width, height, options);
  return new Promise((resolve) => {
    offscreen.toBlob((blob) => resolve(blob), 'image/png');
  });
}

/**
 * Guard against legacy double-photo Cloudinary URLs that layered `publicId` onto itself.
 */
export function safeDesignPreviewUrl(overlayUrl, fallbackUrl = '') {
  if (!overlayUrl) return fallbackUrl;
  if (overlayUrl.includes('/l_') && overlayUrl.includes('/fl_layer_apply/')) {
    return (
      fallbackUrl ||
      overlayUrl.replace(/\/w_800,h_900,c_pad,[^/]+\/l_[^/]+\/fl_layer_apply\//, '/')
    );
  }
  return overlayUrl;
}
