'use client';

import Link from 'next/link';
import { Project } from '@/types';
import { ArrowRight } from 'lucide-react';

interface ProjectCardProps {
  project: Project;
}

const statusConfig = {
  idle: { label: 'Ready', className: 'bg-gray-100 text-gray-600' },
  processing: { label: 'Processing', className: 'bg-yellow-100 text-yellow-700' },
  done: { label: 'Done', className: 'bg-green-100 text-green-700' },
  error: { label: 'Error', className: 'bg-red-100 text-red-700' },
};

export function ProjectCard({ project }: ProjectCardProps) {
  const status = statusConfig[project.processing_status] ?? statusConfig.idle;
  const date = new Date(project.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Link
      href={`/projects/${project.id}`}
      className="group block bg-white border border-gray-200 rounded-xl p-6 hover:border-indigo-300 hover:shadow-sm transition-all"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate group-hover:text-indigo-600 transition-colors">
            {project.name}
          </h3>
          <p className="text-xs text-gray-400 mt-1">{date}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-400 shrink-0 mt-0.5 transition-colors" />
      </div>

      <div className="mt-4">
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.className}`}
        >
          {status.label}
        </span>
      </div>
    </Link>
  );
}
