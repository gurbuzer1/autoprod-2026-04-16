import { redirect, notFound } from 'next/navigation';
import { createServerClient } from '@/lib/supabase/server';

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: project } = await supabase
    .from('projects')
    .select('id, user_id')
    .eq('id', params.id)
    .single();

  if (!project || project.user_id !== user.id) {
    notFound();
  }

  return <>{children}</>;
}
