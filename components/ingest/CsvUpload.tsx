'use client';

import { useRef, useState } from 'react';
import Papa from 'papaparse';
import { Upload, FileText } from 'lucide-react';
import { toast } from 'sonner';

interface CsvUploadProps {
  onSubmit: (items: { text: string; source: string }[]) => Promise<void>;
  isLoading: boolean;
}

export function CsvUpload({ onSubmit, isLoading }: CsvUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.endsWith('.csv')) {
      setSelectedFile(file);
    } else {
      toast.error('Please drop a CSV file.');
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleUpload = () => {
    if (!selectedFile) {
      toast.error('Please select a CSV file first.');
      return;
    }

    setIsParsing(true);

    Papa.parse<Record<string, string>>(selectedFile, {
      worker: true,
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        setIsParsing(false);

        if (results.errors.length > 0) {
          toast.error('CSV parse error: ' + results.errors[0].message);
          return;
        }

        const rows = results.data;
        if (rows.length === 0) {
          toast.error('CSV file appears to be empty.');
          return;
        }

        // Try to find a text column (common names: text, feedback, body, message, content)
        const textCandidates = ['text', 'feedback', 'body', 'message', 'content', 'description'];
        const sourceCandidates = ['source', 'channel', 'origin', 'type'];

        const headers = Object.keys(rows[0]);
        const textCol =
          headers.find((h) => textCandidates.includes(h.toLowerCase())) ?? headers[0];
        const sourceCol = headers.find((h) => sourceCandidates.includes(h.toLowerCase()));

        const items = rows
          .map((row) => ({
            text: (row[textCol] ?? '').trim(),
            source: sourceCol ? (row[sourceCol] ?? 'csv').trim() : 'csv',
          }))
          .filter((item) => item.text.length > 0);

        if (items.length === 0) {
          toast.error(`No non-empty text found in column "${textCol}".`);
          return;
        }

        await onSubmit(items);
        setSelectedFile(null);
        if (inputRef.current) inputRef.current.value = '';
      },
      error: (err) => {
        setIsParsing(false);
        toast.error('Failed to parse CSV: ' + err.message);
      },
    });
  };

  const busy = isLoading || isParsing;

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => !busy && inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          busy
            ? 'opacity-60 cursor-not-allowed border-gray-200 bg-gray-50'
            : 'border-gray-300 bg-gray-50 hover:border-indigo-400 hover:bg-indigo-50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
          disabled={busy}
        />

        {selectedFile ? (
          <div className="flex flex-col items-center gap-2">
            <FileText className="w-8 h-8 text-indigo-500" />
            <p className="text-sm font-medium text-gray-800">{selectedFile.name}</p>
            <p className="text-xs text-gray-500">
              {(selectedFile.size / 1024).toFixed(1)} KB — Click to change
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload className="w-8 h-8 text-gray-400" />
            <p className="text-sm font-medium text-gray-700">
              Drop a CSV here, or click to browse
            </p>
            <p className="text-xs text-gray-400">
              Columns: <code className="bg-gray-100 px-1 rounded">text</code> (required),{' '}
              <code className="bg-gray-100 px-1 rounded">source</code> (optional)
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleUpload}
        disabled={!selectedFile || busy}
        className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {isParsing ? 'Parsing CSV…' : isLoading ? 'Uploading…' : 'Upload & Analyze'}
      </button>
    </div>
  );
}
