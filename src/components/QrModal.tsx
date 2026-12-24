import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  fullName: string;
  roleTitle: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function isInFinder(row: number, col: number, count: number): boolean {
  const topLeft = row < 7 && col < 7;
  const topRight = row < 7 && col >= count - 7;
  const bottomLeft = row >= count - 7 && col < 7;
  return topLeft || topRight || bottomLeft;
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  cell: number
) {
  const outer = 7 * cell;
  const middle = 5 * cell;
  const inner = 3 * cell;

  // Outer rounded square
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, originX, originY, outer, outer, cell * 1.9);
  ctx.fill();

  // White ring
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, originX + cell, originY + cell, middle, middle, cell * 1.25);
  ctx.fill();

  // Inner dot (monochrome minimal)
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, originX + 2 * cell, originY + 2 * cell, inner, inner, cell * 0.85);
  ctx.fill();
}

async function renderStyledQr(canvas: HTMLCanvasElement, url: string) {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'H' });
  const count = qr.modules.size;
  const data = qr.modules.data;

  const size = 640; // crisp HiDPI render
  const margin = 36;
  const cell = (size - margin * 2) / count;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // Center logo exclusion zone (~22% of QR width — well within H 30% error correction)
  const logoBoxModules = Math.ceil(count * 0.24);
  const centerStart = Math.floor((count - logoBoxModules) / 2);
  const centerEnd = centerStart + logoBoxModules;

  // Draw rounded data modules
  ctx.fillStyle = '#0f172a';
  const pad = cell * 0.12;
  const dotSize = cell - pad * 2;
  const dotRadius = dotSize * 0.42;

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!data[r * count + c]) continue;
      if (isInFinder(r, c, count)) continue;
      if (r >= centerStart && r < centerEnd && c >= centerStart && c < centerEnd) continue;

      const x = margin + c * cell + pad;
      const y = margin + r * cell + pad;
      drawRoundedRect(ctx, x, y, dotSize, dotSize, dotRadius);
      ctx.fill();
    }
  }

  // Draw 3 stylized finder eyes
  drawFinderEye(ctx, margin, margin, cell);
  drawFinderEye(ctx, margin + (count - 7) * cell, margin, cell);
  drawFinderEye(ctx, margin, margin + (count - 7) * cell, cell);

  // Draw center white badge + logo
  const badgeSize = logoBoxModules * cell;
  const badgeX = margin + centerStart * cell;
  const badgeY = margin + centerStart * cell;

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, badgeX - 4, badgeY - 4, badgeSize + 8, badgeSize + 8, badgeSize * 0.24);
  ctx.fill();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, badgeX + 2, badgeY + 2, badgeSize - 4, badgeSize - 4, badgeSize * 0.2);
  ctx.stroke();

  try {
    const logo = new Image();
    logo.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      logo.onload = () => resolve();
      logo.onerror = () => reject();
      logo.src = '/img/logoBold.svg';
    });
    const maxLogoBox = badgeSize * 0.68;
    const natW = logo.naturalWidth || logo.width || 1;
    const natH = logo.naturalHeight || logo.height || 1;
    const scale = Math.min(maxLogoBox / natW, maxLogoBox / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    ctx.drawImage(
      logo,
      badgeX + (badgeSize - drawW) / 2,
      badgeY + (badgeSize - drawH) / 2,
      drawW,
      drawH
    );
  } catch {
    // Fallback monogram if logo SVG fails to load
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${Math.round(badgeSize * 0.42)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DC', badgeX + badgeSize / 2, badgeY + badgeSize / 2);
  }
}

export default function QrModal({ open, onClose, fullName, roleTitle }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const currentUrl = window.location.origin + window.location.pathname;
    setUrl(currentUrl);

    if (canvasRef.current) {
      renderStyledQr(canvasRef.current, currentUrl).catch(() => {});
    }

    document.body.dataset.modalOpen = 'true';
    window.dispatchEvent(new Event('portfolio-modal-open'));
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      delete document.body.dataset.modalOpen;
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share portfolio QR code"
    >
      <div
        className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          aria-label="Close QR modal"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1">
          Quick Share
        </p>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-zinc-100">{fullName}</h3>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mb-5">{roleTitle}</p>

        <div className="mx-auto w-60 h-60 rounded-2xl bg-white p-2.5 border border-slate-200 shadow-inner flex items-center justify-center mb-5 overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain"
            aria-label="Portfolio QR Code"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 px-3 py-2">
          <span className="text-xs font-mono text-slate-600 dark:text-zinc-400 truncate flex-1 text-left">
            {url}
          </span>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 transition-opacity cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
}
