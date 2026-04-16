import { useQuery } from '@tanstack/react-query';
import { Theme } from '@/types';

export function useThemes(projectId: string, enabled = true) {
  return useQuery<{ themes: Theme[] }>({
    queryKey: ['themes', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/themes`);
      if (!res.ok) throw new Error('Failed to fetch themes');
      return res.json();
    },
    enabled,
  });
}
