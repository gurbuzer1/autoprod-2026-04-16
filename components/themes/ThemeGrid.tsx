'use client';

import { useThemes } from '@/lib/hooks/useThemes';
import { ThemeCard } from './ThemeCard';
import { Layers } from 'lucide-react';

interface ThemeGridProps {
  projectId: string;
  processingStatus: string;
  onSelectTheme: (themeId: string) => void;
}

function ThemeSkeleton() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
      <div className="space-y-2 mb-4">
        <div className="h-3 bg-gray-100 rounded w-full" />
        <div className="h-3 bg-gray-100 rounded w-5/6" />
        <div className="h-3 bg-gray-100 rounded w-2/3" />
      </div>
      <div className="h-3 bg-gray-100 rounded w-1/4" />
    </div>
  );
}

export function ThemeGrid({ projectId, processingStatus, onSelectTheme }: ThemeGridProps) {
  const { data, isLoading, isError } = useThemes(projectId);

  const themes = data?.themes ?? [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <ThemeSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-12 bg-red-50 border border-red-100 rounded-xl">
        <p className="text-sm text-red-600 font-medium">Failed to load themes.</p>
        <p className="text-xs text-red-400 mt-1">Please refresh the page to try again.</p>
      </div>
    );
  }

  if (themes.length === 0) {
    if (processingStatus === 'processing') {
      // Processing banner is shown; no need for a second empty state
      return null;
    }

    return (
      <div className="text-center py-16 bg-white border border-dashed border-gray-200 rounded-xl">
        <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
          <Layers className="w-5 h-5 text-gray-400" />
        </div>
        <h3 className="text-sm font-semibold text-gray-700 mb-1">No themes yet</h3>
        <p className="text-xs text-gray-400">
          Add feedback above and click &ldquo;Analyze Feedback&rdquo; to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {themes.map((theme) => (
        <ThemeCard
          key={theme.id}
          theme={theme}
          onClick={() => onSelectTheme(theme.id)}
        />
      ))}
    </div>
  );
}
