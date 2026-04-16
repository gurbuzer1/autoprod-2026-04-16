'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PasteInput } from './PasteInput';
import { CsvUpload } from './CsvUpload';

interface IngestPanelProps {
  projectId: string;
  onIngestStarted: () => void;
}

type Tab = 'paste' | 'csv';

export function IngestPanel({ projectId, onIngestStarted }: IngestPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>('paste');
  const [isIngesting, setIsIngesting] = useState(false);

  const handleSubmit = async (items: { text: string; source: string }[]) => {
    if (items.length === 0) {
      toast.error('No feedback items to ingest.');
      return;
    }

    setIsIngesting(true);

    try {
      const res = await fetch(`/api/projects/${projectId}/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Ingest failed');
      }

      const data = await res.json();
      toast.success(`${data.accepted} feedback items accepted — AI is now analyzing…`);
      onIngestStarted();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      toast.error(message);
    } finally {
      setIsIngesting(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <h2 className="text-base font-semibold text-gray-900 mb-4">Add Feedback</h2>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {(['paste', 'csv'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'paste' ? 'Paste Text' : 'Upload CSV'}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'paste' ? (
        <PasteInput onSubmit={handleSubmit} isLoading={isIngesting} />
      ) : (
        <CsvUpload onSubmit={handleSubmit} isLoading={isIngesting} />
      )}
    </div>
  );
}
