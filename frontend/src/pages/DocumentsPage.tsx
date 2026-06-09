import { ChangeEvent, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, RefreshCw, RotateCcw, Trash2 } from "lucide-react";

import {
  buildIndex,
  deleteDocument,
  getIndexStatus,
  listDocuments,
  resetIndex,
  uploadDocument
} from "../api/client";
import type { DocumentsCopy, Language } from "../uiCopy";

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(seconds: number, language: Language) {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-US", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(seconds * 1000));
}

export function DocumentsPage({ copy, language }: { copy: DocumentsCopy; language: Language }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const documentsQuery = useQuery({ queryKey: ["documents"], queryFn: listDocuments });
  const statusQuery = useQuery({ queryKey: ["index-status"], queryFn: getIndexStatus });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["documents"] });
    void queryClient.invalidateQueries({ queryKey: ["index-status"] });
  };

  const uploadMutation = useMutation({
    mutationFn: uploadDocument,
    onSuccess: () => {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      invalidate();
    }
  });

  const buildMutation = useMutation({ mutationFn: buildIndex, onSuccess: invalidate });
  const resetMutation = useMutation({ mutationFn: resetIndex, onSuccess: invalidate });
  const deleteMutation = useMutation({ mutationFn: deleteDocument, onSuccess: invalidate });

  const documents = documentsQuery.data?.documents ?? [];
  const status = statusQuery.data;
  const indexedCount = useMemo(() => documents.filter((document) => document.indexed).length, [documents]);

  const isBusy = uploadMutation.isPending || buildMutation.isPending || resetMutation.isPending || deleteMutation.isPending;

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.target.files?.[0] ?? null);
  }

  function handleUpload() {
    if (selectedFile) uploadMutation.mutate(selectedFile);
  }

  function handleReset() {
    if (window.confirm(copy.confirmations.reset)) {
      resetMutation.mutate();
    }
  }

  return (
    <section className="page-stack">
      <div className="metric-grid">
        <article className="metric-card">
          <span>{copy.metrics.documents}</span>
          <strong>{documents.length}</strong>
          <small>
            {indexedCount} {copy.metrics.indexed}
          </small>
        </article>
        <article className="metric-card">
          <span>{copy.metrics.chunks}</span>
          <strong>{status?.total_chunks ?? 0}</strong>
          <small>{status?.vector_store_ready ? copy.metrics.ready : copy.metrics.empty}</small>
        </article>
        <article className="metric-card wide">
          <span>{copy.metrics.storage}</span>
          <strong>{status?.chroma_path ?? "data/chroma"}</strong>
          <small>{status?.manifest_path ?? "data/index_manifest.json"}</small>
        </article>
      </div>

      <div className="surface document-command">
        <div>
          <p className="eyebrow">{copy.command.eyebrow}</p>
          <h2>{copy.command.title}</h2>
          <p className="muted">{copy.command.description}</p>
        </div>
        <div className="command-actions">
          <label className="file-picker">
            <FileUp size={16} aria-hidden="true" />
            <span>{selectedFile ? selectedFile.name : copy.command.chooseFile}</span>
            <input ref={fileInputRef} accept=".pdf,.md,.markdown,.txt" type="file" onChange={handleFileChange} />
          </label>
          <button className="button primary" disabled={!selectedFile || uploadMutation.isPending} onClick={handleUpload}>
            {copy.command.upload}
          </button>
          <button className="button" disabled={isBusy} onClick={() => buildMutation.mutate()}>
            <RefreshCw size={16} aria-hidden="true" />
            {copy.command.indexChanged}
          </button>
          <button className="button danger" disabled={isBusy} onClick={handleReset}>
            <RotateCcw size={16} aria-hidden="true" />
            {copy.command.rebuild}
          </button>
        </div>
      </div>

      {(documentsQuery.isError ||
        statusQuery.isError ||
        uploadMutation.isError ||
        buildMutation.isError ||
        resetMutation.isError ||
        deleteMutation.isError) && <div className="alert danger">{copy.alerts.operationFailed}</div>}

      <div className="surface table-surface">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{copy.inventory.eyebrow}</p>
            <h2>{copy.inventory.title}</h2>
          </div>
          <span>{documents.length}</span>
        </div>

        {documents.length === 0 ? (
          <div className="empty-inline">{copy.inventory.empty}</div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{copy.table.name}</th>
                  <th>{copy.table.type}</th>
                  <th>{copy.table.size}</th>
                  <th>{copy.table.status}</th>
                  <th>{copy.table.chunks}</th>
                  <th>{copy.table.updated}</th>
                  <th>{copy.table.action}</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((document) => (
                  <tr key={document.document_id}>
                    <td>
                      <strong>{document.source_name}</strong>
                      <small>{document.source_path}</small>
                      {document.error ? <em>{document.error}</em> : null}
                    </td>
                    <td>{document.source_type}</td>
                    <td>{formatBytes(document.size_bytes)}</td>
                    <td>
                      <span className={document.indexed ? "pill success" : "pill muted-pill"}>
                        {document.indexed ? copy.status.indexed : copy.status.pending}
                      </span>
                    </td>
                    <td>{document.chunk_count}</td>
                    <td>{formatDate(document.modified_at, language)}</td>
                    <td>
                      <button
                        className="icon-button"
                        title={copy.actions.deleteTitle}
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              `${copy.confirmations.deletePrefix}${document.source_name}${copy.confirmations.deleteSuffix}`
                            )
                          ) {
                            deleteMutation.mutate(document.document_id);
                          }
                        }}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
