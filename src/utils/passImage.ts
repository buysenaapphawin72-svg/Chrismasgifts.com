import { WishPass } from '../data/thailand';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function downloadWishPassPng(pass: WishPass): void {
  const width = 960;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Festive background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#103B22');
  bg.addColorStop(0.55, '#172F66');
  bg.addColorStop(1, '#68171C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Decorative subtle snow dots
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 197) % (width - 40)) + 20;
    const sy = ((i * 131) % (height - 40)) + 20;
    const sr = 1.5 + (i % 4) * 1.1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cream ticket card
  const tx = 48;
  const ty = 48;
  const tw = width - 96;
  const th = height - 96;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, tx, ty, tw, th, 24);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.restore();

  // Dashed crimson ticket border
  ctx.save();
  roundRect(ctx, tx + 14, ty + 14, tw - 28, th - 28, 16);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.stroke();
  ctx.restore();

  // Top crimson ribbon header inside card
  ctx.save();
  roundRect(ctx, tx + 34, ty + 34, tw - 68, 84, 14);
  const headerGrad = ctx.createLinearGradient(tx + 34, 0, tx + tw - 34, 0);
  headerGrad.addColorStop(0, '#DC2626');
  headerGrad.addColorStop(1, '#991B1B');
  ctx.fillStyle = headerGrad;
  ctx.fill();
  ctx.restore();

  const sansFont = '"IBM Plex Sans Thai", system-ui, sans-serif';
  const monoFont = '"IBM Plex Mono", ui-monospace, monospace';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 32px ${sansFont}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('บัตรโดยสารคำอธิษฐาน · NP-26', tx + 62, ty + 76);

  ctx.fillStyle = '#FEF3C7';
  ctx.font = `600 22px ${monoFont}`;
  ctx.textAlign = 'right';
  ctx.fillText(pass.c, tx + tw - 62, ty + 76);
  ctx.textAlign = 'left';

  // Details grid
  const startY = ty + 178;
  const rows: [string, string, boolean][] = [
    ['ชื่อเล่น', pass.n, false],
    ['จังหวัด', pass.p, false],
    ['สิ่งที่อยากได้', pass.w, false],
    ['รหัสบัตร', pass.c, true],
  ];

  rows.forEach(([label, value, isMono], index) => {
    const ry = startY + index * 58;
    ctx.fillStyle = '#64748B';
    ctx.font = `500 22px ${sansFont}`;
    ctx.fillText(label, tx + 62, ry);

    ctx.fillStyle = isMono ? '#B91C1C' : '#0F172A';
    ctx.font = isMono ? `600 25px ${monoFont}` : `700 26px ${sansFont}`;
    const maxW = tw - 290;
    const clipped =
      ctx.measureText(value).width > maxW
        ? `${value.slice(0, 26)}…`
        : value;
    ctx.fillText(clipped, tx + 240, ry);

    if (index < rows.length - 1) {
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx + 62, ry + 28);
      ctx.lineTo(tx + tw - 62, ry + 28);
      ctx.stroke();
    }
  });

  // Footer confirmation line
  ctx.fillStyle = '#15803D';
  ctx.font = `700 24px ${sansFont}`;
  ctx.fillText('ซานต้าได้รับคำอธิษฐานแล้ว · ขอบคุณนะ 🎄', tx + 62, ty + th - 58);

  const link = document.createElement('a');
  link.download = `${pass.c}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
