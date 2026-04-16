'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Copy, FileText, Quote, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Theme, FeedbackItem } from '@/types';

interface ThemeDetailSheetProps {
  themeId: string | null;
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
}

interface ThemeDetailResponse {
  theme: Theme;
  feedbackItems: FeedbackItem[];
}

export function ThemeDetailSheet({
  themeId,
  isOpen,
  onClose,
  projectId,
}: ThemeDetailSheetProps) {
  const [prdSnippet, setPrdSnippet] = useState<string | null>(null);
  const [isGeneratingPrd, setIsGeneratingPrd] = useState(false);

  const { data, isLoading, isError } = useQuery<ThemeDetailResponse>({
    queryKey: ['theme-detail', projectId, themeId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/themes/${themeId}`);
      if (!res.ok) throw new Error('Failed to fetch theme');
      return res.json();
    },
    enabled: isOpen && !!themeId,
  });

  const handleGeneratePrd = async () => {
    if (!themeId) return;
    setIsGeneratingPrd(true);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/themes/${themeId}/generate-prd`,
        { method: 'POST' }
      );
      if (!res.ok) throw new Error('Failed to generate PRD');
      const body = await res.json();
      setPrdSnippet(body.prd_snippet);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      toast.error(message);
    } finally {
      setIsGeneratingPrd(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!prdSnippet) return;
    try {
      await navigator.clipboard.writeText(prdSnippet);
      toast.success('Copied to clipboard!');
    } catch {
      toast.error('Failed to copy to clipboard.');
    }
  };

  const handleClose = () => {
    setPrdSnippet(null);
    onClose();
  };

  if (!isOpen) return null;

  const theme = data?.theme;
  const feedbackItems = data?.feedbackItems ?? [];

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Sheet */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-xl bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
          <h2 className="text-base font-semibold text-gray-900 truncate pr-4">
            {isLoading ? 'Loading…' : (theme?.label ?? 'Theme Detail')}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {isLoading && (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
            </div>
          )}

          {isError && (
            <div className="text-center py-12">
              <p className="text-sm text-red-600">Failed to load theme details.</p>
            </div>
          )}

          {theme && (
            <>
              {/* Summary */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-indigo-600 uppercase tracking-widest">
                    Summary
                  </span>
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded-full">
                    {theme.item_count} {theme.item_count === 1 ? 'signal' : 'signals'}
                  </span>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">{theme.summary}</p>
              </div>

              {/* Signals */}
              {feedbackItems.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
                    User Signals
                  </p>
                  <div className="space-y-3">
                    {feedbackItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex gap-3 bg-gray-50 border border-gray-100 rounded-lg p-4"
                      >
                        <Quote className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {item.text}
                          </p>
                          {item.source && (
                            <p className="text-xs text-gray-400 mt-1.5">
                              Source: {item.source}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PRD section */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
                  PRD Snippet
                </p>

                {!prdSnippet ? (
                  <button
                    onClick={handleGeneratePrd}
                    disabled={isGeneratingPrd}
                    className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                  >
                    {isGeneratingPrd ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating…
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4" />
                        Generate PRD
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <pre className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs text-gray-700 whitespace-pre-wrap leading-relaxed overflow-x-auto font-mono">
                      {prdSnippet}
                    </pre>
                    <div className="flex gap-2">
                      <button
                        onClick={handleCopyMarkdown}
                        className="inline-flex items-center gap-2 border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                        Copy Markdown
                      </button>
                      <button
                        onClick={() => setPrdSnippet(null)}
                        className="text-xs text-gray-400 hover:text-gray-600 px-3 py-2 transition-colors"
                      >
                        Regenerate
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
