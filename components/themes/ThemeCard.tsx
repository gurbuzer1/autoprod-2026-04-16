'use client';

import { Theme } from '@/types';
import { MessageSquare, ChevronRight } from 'lucide-react';

interface ThemeCardProps {
  theme: Theme;
  onClick: () => void;
}

export function ThemeCard({ theme, onClick }: ThemeCardProps) {
  const excerpt =
    theme.summary.length > 120
      ? theme.summary.slice(0, 120).trimEnd() + '…'
      : theme.summary;

  return (
    <button
      onClick={onClick}
      className="group w-full text-left bg-white border border-gray-200 rounded-xl p-5 hover:border-indigo-300 hover:shadow-sm transition-all"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors leading-snug">
          {theme.label}
        </h3>
        <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-400 shrink-0 mt-0.5 transition-colors" />
      </div>

      <p className="text-sm text-gray-500 leading-relaxed mb-4">{excerpt}</p>

      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        <MessageSquare className="w-3.5 h-3.5" />
        <span>
          <span className="font-semibold text-gray-700">{theme.item_count}</span>{' '}
          {theme.item_count === 1 ? 'signal' : 'signals'}
        </span>
      </div>
    </button>
  );
}
