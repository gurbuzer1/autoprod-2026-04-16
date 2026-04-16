'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Project } from '@/types';
import { IngestPanel } from '@/components/ingest/IngestPanel';
import { ProcessingBanner } from '@/components/ingest/ProcessingBanner';
import { ThemeGrid } from '@/components/themes/ThemeGrid';
import { ThemeDetailSheet } from '@/components/themes/ThemeDetailSheet';

interface ProjectWorkspaceProps {
  project: Project;
}

export function ProjectWorkspace({ project }: ProjectWorkspaceProps) {
  const queryClient = useQueryClient();
  const [isIngesting, setIsIngesting] = useState(
    project.processing_status === 'processing'
  );
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const handleIngestStarted = () => {
    setIsIngesting(true);
  };

  const handleProcessingDone = () => {
    setIsIngesting(false);
    queryClient.invalidateQueries({ queryKey: ['themes', project.id] });
  };

  const handleSelectTheme = (themeId: string) => {
    setSelectedThemeId(themeId);
    setIsSheetOpen(true);
  };

  const handleCloseSheet = () => {
    setIsSheetOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Processing banner */}
      {isIngesting && (
        <ProcessingBanner
          projectId={project.id}
          onDone={handleProcessingDone}
        />
      )}

      {/* Ingest panel */}
      <IngestPanel
        projectId={project.id}
        onIngestStarted={handleIngestStarted}
      />

      {/* Themes */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Feedback Themes</h2>
        <ThemeGrid
          projectId={project.id}
          processingStatus={project.processing_status}
          onSelectTheme={handleSelectTheme}
        />
      </div>

      {/* Theme detail sheet */}
      <ThemeDetailSheet
        themeId={selectedThemeId}
        isOpen={isSheetOpen}
        onClose={handleCloseSheet}
        projectId={project.id}
      />
    </div>
  );
}
