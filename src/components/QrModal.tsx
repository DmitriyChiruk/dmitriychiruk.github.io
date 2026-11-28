import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  fullName: string;
  roleTitle: string;
}

export default function QrModal({ open, onClose, fullName, roleTitle }: Props) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const currentUrl = window.location.origin + window.location.pathname;
    setUrl(currentUrl);
    QRCode.toDataURL(currentUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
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

        <div className="mx-auto w-56 h-56 rounded-2xl bg-white p-3 border border-slate-200 shadow-inner flex items-center justify-center mb-5">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="Portfolio QR Code" className="w-full h-full object-contain" />
          ) : (
            <div className="text-xs text-slate-400">Generating QR...</div>
          )}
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
