import { createServerClient } from '@/lib/supabase/server';
import { ProjectWorkspace } from '@/components/projects/ProjectWorkspace';
import { notFound } from 'next/navigation';
import { Project } from '@/types';

export default async function ProjectPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = await createServerClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', params.id)
    .single();

  if (!project) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
          <a href="/dashboard" className="text-xl font-bold text-indigo-600">
            LoopLens
          </a>
          <span className="text-gray-300">/</span>
          <span className="text-sm font-medium text-gray-700">{project.name}</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ProjectWorkspace project={project as Project} />
      </main>
    </div>
  );
}
