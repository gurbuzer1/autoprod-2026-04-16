import { createServerClient } from '@/lib/supabase/server';
import { ProjectList } from '@/components/dashboard/ProjectList';
import { Project } from '@/types';

export const metadata = {
  title: 'Dashboard — LoopLens',
};

export default async function DashboardPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', user!.id)
    .order('created_at', { ascending: false });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <span className="text-xl font-bold text-indigo-600">LoopLens</span>
          <span className="text-sm text-gray-500">{user!.email}</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <ProjectList projects={(projects as Project[]) ?? []} />
      </main>
    </div>
  );
}
