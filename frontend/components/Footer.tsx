import React from 'react';
import { ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-zinc-900 bg-zinc-950/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-3 sm:py-4">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 text-center">
          <p className="text-zinc-500 text-xs sm:text-sm font-bold">
            Built by{' '}
            <a
              href="https://monarch-labs.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-green-500 hover:text-green-400 font-black transition-colors inline-flex items-center gap-1 group"
            >
              Monarch Labs Inc.
              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};
