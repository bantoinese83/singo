import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check } from 'lucide-react';
import { useToast } from '../context/ToastContext';

interface QRCodeDisplayProps {
  gamePin: string;
  gameUrl?: string;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ gamePin, gameUrl }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  // Generate full URL for QR code
  const fullUrl = gameUrl ?? `${window.location.origin}?pin=${gamePin}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      showToast('Game link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy link. Please share manually.', 'error');
    }
  };

  return (
    <div className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800 text-center">
      <h3 className="text-lg font-black mb-4 text-white">Quick Join QR Code</h3>
      <div className="bg-white p-4 rounded-xl inline-block mb-4">
        <QRCodeSVG value={fullUrl} size={200} level="H" />
      </div>
      <p className="text-zinc-400 text-sm mb-2">Scan to join game instantly!</p>
      <p className="text-zinc-500 text-xs mb-4">
        Game PIN: <span className="font-mono font-black text-green-500">{gamePin}</span>
      </p>
      <button
        onClick={() => {
          void handleCopy();
        }}
        className="flex items-center justify-center gap-2 w-full px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl border border-zinc-700 transition-all text-sm font-bold text-white"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-green-500" />
            Copied!
          </>
        ) : (
          <>
            <Copy className="w-4 h-4" />
            Copy Link
          </>
        )}
      </button>
    </div>
  );
};
