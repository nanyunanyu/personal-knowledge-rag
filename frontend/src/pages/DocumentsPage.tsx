import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { getIndexStatus, listDocuments } from "../api/client";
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
  const documentsQuery = useQuery({ queryKey: ["documents"], queryFn: listDocuments });
  const statusQuery = useQuery({ queryKey: ["index-status"], queryFn: getIndexStatus });

  const documents = documentsQuery.data?.documents ?? [];
  const status = statusQuery.data;
  const indexedCount = useMemo(() => documents.filter((document) => document.indexed).length, [documents]);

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

      {(documentsQuery.isError || statusQuery.isError) && (
        <div className="alert danger">{copy.alerts.operationFailed}</div>
      )}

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
