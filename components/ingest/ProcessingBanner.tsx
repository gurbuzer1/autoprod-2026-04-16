'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Cpu } from 'lucide-react';
import { useIngestStatus } from '@/lib/hooks/useIngestStatus';

interface ProcessingBannerProps {
  projectId: string;
  onDone: () => void;
}

export function ProcessingBanner({ projectId, onDone }: ProcessingBannerProps) {
  const queryClient = useQueryClient();

  const { data } = useIngestStatus({
    projectId,
    enabled: true,
    onDone: () => {
      queryClient.invalidateQueries({ queryKey: ['themes', projectId] });
      onDone();
    },
  });

  const status = data?.status ?? 'processing';
  const themeCount = data?.theme_count ?? 0;

  if (status === 'done' || status === 'error') {
    return null;
  }

  return (
    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center shrink-0">
          <Cpu className="w-4 h-4 text-indigo-600 animate-pulse" />
        </div>
        <div>
          <p className="text-sm font-semibold text-indigo-900">
            AI is clustering your feedback…
          </p>
          <p className="text-xs text-indigo-600 mt-0.5">
            {themeCount > 0
              ? `${themeCount} theme${themeCount !== 1 ? 's' : ''} found so far`
              : 'This usually takes 15–60 seconds'}
          </p>
        </div>
      </div>

      {/* Indeterminate progress bar */}
      <div className="h-1.5 bg-indigo-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-500 rounded-full animate-[indeterminate-progress_1.5s_ease-in-out_infinite]"
          style={{ width: '40%' }}
        />
      </div>
    </div>
  );
}
