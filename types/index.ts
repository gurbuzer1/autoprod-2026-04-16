export interface Project {
  id: string;
  name: string;
  description?: string;
  user_id: string;
  processing_status: 'idle' | 'processing' | 'done' | 'error';
  created_at: string;
  updated_at: string;
}

export interface Theme {
  id: string;
  project_id: string;
  label: string;
  summary: string;
  item_count: number;
  created_at: string;
}

export interface FeedbackItem {
  id: string;
  project_id: string;
  theme_id: string | null;
  text: string;
  source: string;
  created_at: string;
}

export interface IngestStatus {
  status: 'idle' | 'processing' | 'done' | 'error';
  theme_count: number;
  error_message: string | null;
}

export interface IngestPayload {
  items: { text: string; source: string }[];
}

export interface IngestResponse {
  accepted: number;
  status: 'processing';
}

export interface PrdResponse {
  prd_snippet: string;
}
