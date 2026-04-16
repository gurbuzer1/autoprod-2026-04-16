'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  feedback: z
    .string()
    .min(20, 'Please enter at least 20 characters of feedback.'),
});

type FormValues = z.infer<typeof schema>;

interface PasteInputProps {
  onSubmit: (items: { text: string; source: string }[]) => Promise<void>;
  isLoading: boolean;
}

export function PasteInput({ onSubmit, isLoading }: PasteInputProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const handleFormSubmit = async (values: FormValues) => {
    // Split by double newlines (paragraphs) or by single newlines if no paragraphs exist
    const raw = values.feedback.trim();
    const blocks = raw
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter((b) => b.length > 0);

    const items =
      blocks.length > 1
        ? blocks.map((text) => ({ text, source: 'paste' }))
        : [{ text: raw, source: 'paste' }];

    await onSubmit(items);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-3">
      <div>
        <label
          htmlFor="feedback-paste"
          className="block text-sm font-medium text-gray-700 mb-1.5"
        >
          Paste your feedback
        </label>
        <textarea
          id="feedback-paste"
          {...register('feedback')}
          rows={8}
          placeholder="Paste support tickets, survey responses, user interview notes, or any raw feedback here. Separate individual items with blank lines for best results."
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder:text-gray-400 leading-relaxed"
        />
        {errors.feedback && (
          <p className="mt-1.5 text-xs text-red-600">{errors.feedback.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? 'Analyzing…' : 'Analyze Feedback'}
      </button>
    </form>
  );
}
