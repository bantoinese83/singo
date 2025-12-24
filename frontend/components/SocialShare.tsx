import React from 'react';
import { Share2, Twitter, Facebook, Copy, Check } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useState } from 'react';

interface SocialShareProps {
  winnerName: string;
  gamePin: string;
  playlistName: string;
}

export const SocialShare: React.FC<SocialShareProps> = ({ winnerName, gamePin, playlistName }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const shareText = `🎉 ${winnerName} just won BINGO at ${playlistName}! 🎵 Join the fun - Game PIN: ${gamePin} #Singo #MusicBingo`;

  const handleShare = async (platform: 'twitter' | 'facebook' | 'copy') => {
    const url = window.location.origin;
    const fullText = `${shareText}\n${url}`;

    if (platform === 'twitter') {
      const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(fullText)}`;
      window.open(twitterUrl, '_blank', 'width=550,height=420');
    } else if (platform === 'facebook') {
      const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(shareText)}`;
      window.open(facebookUrl, '_blank', 'width=550,height=420');
    } else if (platform === 'copy') {
      try {
        await navigator.clipboard.writeText(fullText);
        setCopied(true);
        showToast('Share text copied to clipboard!', 'success');
        setTimeout(() => setCopied(false), 2000);
      } catch {
        showToast('Could not copy. Please share manually.', 'error');
      }
    }

    // Try native share API if available
    if (navigator.share && platform === 'copy') {
      try {
        await navigator.share({
          title: `${winnerName} Won BINGO!`,
          text: shareText,
          url,
        });
        return;
      } catch {
        // Fall back to clipboard
      }
    }
  };

  return (
    <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
      <div className="flex items-center gap-2 mb-4">
        <Share2 className="w-5 h-5 text-green-500" />
        <h4 className="text-sm font-black text-white">Share Winner</h4>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => {
            void handleShare('twitter');
          }}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded-lg transition-all group"
          title="Share on Twitter"
        >
          <Twitter className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-bold text-blue-400 hidden sm:inline">Twitter</span>
        </button>
        <button
          onClick={() => {
            void handleShare('facebook');
          }}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/30 rounded-lg transition-all group"
          title="Share on Facebook"
        >
          <Facebook className="w-4 h-4 text-blue-500 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-bold text-blue-500 hidden sm:inline">Facebook</span>
        </button>
        <button
          onClick={() => {
            void handleShare('copy');
          }}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg transition-all group"
          title="Copy share text"
        >
          {copied ? (
            <Check className="w-4 h-4 text-green-500" />
          ) : (
            <Copy className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
          )}
          <span className="text-xs font-bold text-zinc-400 hidden sm:inline">Copy</span>
        </button>
      </div>
    </div>
  );
};
