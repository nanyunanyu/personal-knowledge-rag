import { useAuthStore } from "../stores/authStore";

export type HealthResponse = {
  status: string;
  app: string;
  environment: string;
};

export type RuntimeConfigResponse = {
  embedding_provider: string;
  embedding_model: string;
  embedding_dimensions?: number | null;
  retriever_k: number;
  chunk_size: number;
  chunk_overlap: number;
  vector_store: string;
};

export type DocumentRecord = {
  document_id: string;
  source_path: string;
  source_name: string;
  source_type: string;
  size_bytes: number;
  modified_at: number;
  indexed: boolean;
  chunk_count: number;
  error?: string | null;
};

export type DocumentListResponse = {
  documents: DocumentRecord[];
};

export type IndexStatus = {
  indexed_documents: number;
  total_chunks: number;
  vector_store_ready: boolean;
  manifest_path: string;
  chroma_path: string;
  errors: string[];
};

export type IndexBuildResponse = IndexStatus & {
  scanned_documents: number;
  indexed_now: number;
  skipped_unchanged: number;
  deleted_documents: number;
};

export type RetrievalRequest = {
  query: string;
  top_k: number;
  source_type?: string;
};

export type RetrievedChunk = {
  chunk_id: string;
  text: string;
  score?: number | null;
  source_name: string;
  source_path: string;
  source_type: string;
  page?: number | null;
  heading?: string | null;
  chunk_index: number;
};

export type RetrievalResponse = {
  query: string;
  items: RetrievedChunk[];
};

export type ChatRequest = {
  query: string;
  top_k: number;
  source_type?: string;
};

export type ChatResponse = {
  query: string;
  answer: string;
  citations: RetrievedChunk[];
};

export type LoginResponse = {
  access_token: string;
  token_type: string;
};

async function requestJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const token = useAuthStore.getState().token;
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(input, { ...init, headers });

  if (response.status === 401) {
    // Token missing/expired/invalid: drop it so the UI falls back to the login form.
    useAuthStore.getState().logout();
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function loginAdmin(username: string, password: string): Promise<LoginResponse> {
  return requestJson<LoginResponse>("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
}

export function getHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export function getRuntimeConfig(): Promise<RuntimeConfigResponse> {
  return requestJson<RuntimeConfigResponse>("/api/runtime-config");
}

export function listDocuments(): Promise<DocumentListResponse> {
  return requestJson<DocumentListResponse>("/api/documents");
}

export function getIndexStatus(): Promise<IndexStatus> {
  return requestJson<IndexStatus>("/api/index/status");
}

export function buildIndex(): Promise<IndexBuildResponse> {
  return requestJson<IndexBuildResponse>("/api/index/build", { method: "POST" });
}

export function resetIndex(): Promise<IndexBuildResponse> {
  return requestJson<IndexBuildResponse>("/api/index/reset", { method: "POST" });
}

export async function uploadDocument(file: File): Promise<DocumentRecord> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await requestJson<{ document: DocumentRecord }>("/api/documents/upload", {
    method: "POST",
    body: formData
  });
  return response.document;
}

export function deleteDocument(documentId: string): Promise<{ status: string; document_id: string }> {
  return requestJson<{ status: string; document_id: string }>(`/api/documents/${documentId}`, {
    method: "DELETE"
  });
}

export function searchRetrieval(request: RetrievalRequest): Promise<RetrievalResponse> {
  return requestJson<RetrievalResponse>("/api/retrieval/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request)
  });
}

export function askChat(request: ChatRequest): Promise<ChatResponse> {
  return requestJson<ChatResponse>("/api/chat/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request)
  });
}
