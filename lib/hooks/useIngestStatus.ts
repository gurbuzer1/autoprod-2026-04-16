import { useQuery } from '@tanstack/react-query';
import { IngestStatus } from '@/types';

interface UseIngestStatusOptions {
  projectId: string;
  enabled: boolean;
  onDone?: () => void;
}

export function useIngestStatus({ projectId, enabled, onDone }: UseIngestStatusOptions) {
  return useQuery<IngestStatus>({
    queryKey: ['ingest-status', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/status`);
      if (!res.ok) throw new Error('Failed to fetch status');
      return res.json();
    },
    enabled,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 2000;
      if (data.status === 'done' || data.status === 'error') {
        if (data.status === 'done' && onDone) {
          onDone();
        }
        return false;
      }
      return 2000;
    },
    refetchIntervalInBackground: true,
  });
}
