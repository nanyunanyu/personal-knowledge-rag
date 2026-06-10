import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, LogOut, RefreshCw, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";

import {
  buildIndex,
  deleteDocument,
  getIndexStatus,
  listDocuments,
  loginAdmin,
  resetIndex,
  uploadDocument
} from "../api/client";
import type { IndexBuildResponse } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import type { AdminCopy, DocumentsCopy, Language } from "../uiCopy";

type PendingUploadStatus = "pending" | "uploading" | "success" | "error";

type PendingUpload = {
  id: string;
  file: File;
  checked: boolean;
  status: PendingUploadStatus;
  error?: string;
};

const RETRYABLE_INDEX_ERROR_PATTERN =
  /(connection|network|timeout|timed out|temporarily unavailable|econn|enotfound|eai_again|failed to fetch|连接|网络|超时)/i;
const INDEX_RETRY_DELAY_MS = 30_000;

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

function uploadIdFor(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function formatError(error: unknown) {
  if (error instanceof Error) return error.message;
  return String(error);
}

function uploadStatusClass(status: PendingUploadStatus) {
  if (status === "success") return "pill success";
  if (status === "error") return "pill danger";
  return "pill muted-pill";
}

function hasRetryableIndexErrors(response: IndexBuildResponse) {
  return response.errors.some((error) => RETRYABLE_INDEX_ERROR_PATTERN.test(error));
}

export function AdminPage({
  copy,
  documentsCopy,
  language
}: {
  copy: AdminCopy;
  documentsCopy: DocumentsCopy;
  language: Language;
}) {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

  if (!isLoggedIn) {
    return <AdminLogin copy={copy} />;
  }

  return <AdminDashboard copy={copy} documentsCopy={documentsCopy} language={language} />;
}

function AdminLogin({ copy }: { copy: AdminCopy }) {
  const login = useAuthStore((state) => state.login);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const loginMutation = useMutation({
    mutationFn: () => loginAdmin(username.trim(), password),
    onSuccess: (data) => {
      login(data.access_token);
    }
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim() || !password || loginMutation.isPending) return;
    loginMutation.mutate();
  }

  return (
    <section className="admin-login-page">
      <form className="surface admin-login" onSubmit={handleSubmit}>
        <div className="admin-login-head">
          <ShieldCheck size={34} aria-hidden="true" />
          <p className="eyebrow">{copy.loginEyebrow}</p>
          <h2>{copy.loginTitle}</h2>
          <p className="muted">{copy.loginDescription}</p>
        </div>

        {loginMutation.isError ? <div className="alert danger">{copy.loginError}</div> : null}

        <label className="field">
          <span>{copy.usernameLabel}</span>
          <input
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder={copy.usernamePlaceholder}
          />
        </label>
        <label className="field">
          <span>{copy.passwordLabel}</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={copy.passwordPlaceholder}
          />
        </label>

        <button
          className="button primary"
          type="submit"
          disabled={!username.trim() || !password || loginMutation.isPending}
        >
          {loginMutation.isPending ? copy.loggingIn : copy.loginButton}
        </button>
      </form>
    </section>
  );
}

function AdminDashboard({
  copy,
  documentsCopy,
  language
}: {
  copy: AdminCopy;
  documentsCopy: DocumentsCopy;
  language: Language;
}) {
  const queryClient = useQueryClient();
  const logout = useAuthStore((state) => state.logout);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [pendingIndexRetry, setPendingIndexRetry] = useState(false);

  const documentsQuery = useQuery({ queryKey: ["documents"], queryFn: listDocuments });
  const statusQuery = useQuery({ queryKey: ["index-status"], queryFn: getIndexStatus });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["documents"] });
    void queryClient.invalidateQueries({ queryKey: ["index-status"] });
  };

  const uploadMutation = useMutation({ mutationFn: uploadDocument });
  const buildMutation = useMutation({
    mutationFn: buildIndex,
    onSuccess: (data) => {
      setPendingIndexRetry(hasRetryableIndexErrors(data));
      invalidate();
    },
    onError: () => {
      setPendingIndexRetry(true);
    }
  });
  const resetMutation = useMutation({ mutationFn: resetIndex, onSuccess: invalidate });
  const deleteMutation = useMutation({ mutationFn: deleteDocument, onSuccess: invalidate });

  const documents = documentsQuery.data?.documents ?? [];
  const status = statusQuery.data;
  const indexedCount = useMemo(() => documents.filter((document) => document.indexed).length, [documents]);
  const checkedUploadCount = useMemo(() => pendingUploads.filter((item) => item.checked).length, [pendingUploads]);
  const uploadableCheckedCount = useMemo(
    () => pendingUploads.filter((item) => item.checked && item.status !== "success" && item.status !== "uploading").length,
    [pendingUploads]
  );
  const completedUploadCount = useMemo(
    () => pendingUploads.filter((item) => item.status === "success").length,
    [pendingUploads]
  );
  const isUploadingFiles = pendingUploads.some((item) => item.status === "uploading");

  const isBusy = isUploadingFiles || buildMutation.isPending || resetMutation.isPending || deleteMutation.isPending;

  useEffect(() => {
    function retryIndexBuild() {
      if (!pendingIndexRetry || buildMutation.isPending || !window.navigator.onLine) return;
      buildMutation.reset();
      buildMutation.mutate();
    }

    const retryTimer = window.setTimeout(retryIndexBuild, INDEX_RETRY_DELAY_MS);
    window.addEventListener("online", retryIndexBuild);
    return () => {
      window.clearTimeout(retryTimer);
      window.removeEventListener("online", retryIndexBuild);
    };
  }, [buildMutation, pendingIndexRetry]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    setPendingUploads((current) => {
      const existingIds = new Set(current.map((item) => item.id));
      const additions = files
        .map((file) => ({
          id: uploadIdFor(file),
          file,
          checked: true,
          status: "pending" as const
        }))
        .filter((item) => !existingIds.has(item.id));
      return additions.length ? [...current, ...additions] : current;
    });

    event.currentTarget.value = "";
  }

  function togglePendingUpload(id: string) {
    if (isUploadingFiles) return;
    setPendingUploads((current) =>
      current.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  }

  function removePendingUpload(id: string) {
    if (isUploadingFiles) return;
    setPendingUploads((current) => current.filter((item) => item.id !== id));
  }

  function clearCompletedUploads() {
    if (isUploadingFiles) return;
    setPendingUploads((current) => current.filter((item) => item.status !== "success"));
  }

  async function handleUpload() {
    const itemsToUpload = pendingUploads.filter(
      (item) => item.checked && item.status !== "success" && item.status !== "uploading"
    );
    if (!itemsToUpload.length || isBusy) return;

    uploadMutation.reset();
    let uploadedAny = false;

    for (const item of itemsToUpload) {
      setPendingUploads((current) =>
        current.map((pending) =>
          pending.id === item.id ? { ...pending, status: "uploading", error: undefined } : pending
        )
      );

      try {
        await uploadMutation.mutateAsync(item.file);
        uploadedAny = true;
        setPendingUploads((current) =>
          current.map((pending) =>
            pending.id === item.id ? { ...pending, checked: false, status: "success", error: undefined } : pending
          )
        );
      } catch (error) {
        setPendingUploads((current) =>
          current.map((pending) =>
            pending.id === item.id ? { ...pending, status: "error", error: formatError(error) } : pending
          )
        );
      }
    }

    if (uploadedAny) invalidate();
  }

  function handleBuildIndex() {
    setPendingIndexRetry(false);
    buildMutation.reset();
    buildMutation.mutate();
  }

  function handleReset() {
    if (window.confirm(documentsCopy.confirmations.reset)) {
      resetMutation.mutate();
    }
  }

  return (
    <section className="page-stack">
      <div className="surface admin-session-bar">
        <span className="admin-session-note">
          <ShieldCheck size={16} aria-hidden="true" />
          {copy.sessionNote}
        </span>
        <button className="button" type="button" onClick={logout}>
          <LogOut size={16} aria-hidden="true" />
          {copy.logoutButton}
        </button>
      </div>

      <div className="metric-grid">
        <article className="metric-card">
          <span>{documentsCopy.metrics.documents}</span>
          <strong>{documents.length}</strong>
          <small>
            {indexedCount} {documentsCopy.metrics.indexed}
          </small>
        </article>
        <article className="metric-card">
          <span>{documentsCopy.metrics.chunks}</span>
          <strong>{status?.total_chunks ?? 0}</strong>
          <small>{status?.vector_store_ready ? documentsCopy.metrics.ready : documentsCopy.metrics.empty}</small>
        </article>
        <article className="metric-card wide">
          <span>{documentsCopy.metrics.storage}</span>
          <strong>{status?.chroma_path ?? "data/chroma"}</strong>
          <small>{status?.manifest_path ?? "data/index_manifest.json"}</small>
        </article>
      </div>

      <div className="surface document-command">
        <div>
          <p className="eyebrow">{documentsCopy.command.eyebrow}</p>
          <h2>{documentsCopy.command.title}</h2>
          <p className="muted">{documentsCopy.command.description}</p>
        </div>
        <div className="command-actions">
          <label className="file-picker">
            <FileUp size={16} aria-hidden="true" />
            <span>{documentsCopy.command.chooseFile}</span>
            <input
              ref={fileInputRef}
              accept=".pdf,.md,.markdown,.txt"
              multiple
              type="file"
              onChange={handleFileChange}
            />
          </label>
          <button
            className="button primary"
            disabled={!uploadableCheckedCount || isBusy}
            onClick={handleUpload}
          >
            {isUploadingFiles ? documentsCopy.uploadQueue.status.uploading : documentsCopy.command.upload}
          </button>
          <button className="button" disabled={isBusy} onClick={handleBuildIndex}>
            <RefreshCw size={16} aria-hidden="true" />
            {documentsCopy.command.indexChanged}
          </button>
          <button className="button danger" disabled={isBusy} onClick={handleReset}>
            <RotateCcw size={16} aria-hidden="true" />
            {documentsCopy.command.rebuild}
          </button>
        </div>

        {pendingUploads.length > 0 ? (
          <div className="upload-queue">
            <div className="upload-queue-heading">
              <div>
                <strong>{documentsCopy.uploadQueue.title}</strong>
                <small>
                  {checkedUploadCount} / {pendingUploads.length} {documentsCopy.uploadQueue.checked}
                </small>
              </div>
              <button
                className="link-button"
                type="button"
                disabled={!completedUploadCount || isUploadingFiles}
                onClick={clearCompletedUploads}
              >
                {documentsCopy.uploadQueue.clearCompleted}
              </button>
            </div>
            <div className="upload-queue-list">
              {pendingUploads.map((item) => (
                <div className={`upload-queue-row ${item.status}`} key={item.id}>
                  <label className="upload-check">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      disabled={isUploadingFiles}
                      onChange={() => togglePendingUpload(item.id)}
                    />
                  </label>
                  <div className="upload-file">
                    <strong>{item.file.name}</strong>
                    <small>{formatBytes(item.file.size)}</small>
                    {item.error ? <em>{item.error}</em> : null}
                  </div>
                  <span className={uploadStatusClass(item.status)}>{documentsCopy.uploadQueue.status[item.status]}</span>
                  <button
                    className="icon-button"
                    title={documentsCopy.uploadQueue.removeTitle}
                    type="button"
                    disabled={isUploadingFiles}
                    onClick={() => removePendingUpload(item.id)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {pendingIndexRetry ? <div className="alert">{documentsCopy.alerts.retryWhenOnline}</div> : null}

      {(documentsQuery.isError ||
        statusQuery.isError ||
        buildMutation.isError ||
        resetMutation.isError ||
        deleteMutation.isError) && <div className="alert danger">{documentsCopy.alerts.operationFailed}</div>}

      <div className="surface table-surface">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{documentsCopy.inventory.eyebrow}</p>
            <h2>{documentsCopy.inventory.title}</h2>
          </div>
          <span>{documents.length}</span>
        </div>

        {documents.length === 0 ? (
          <div className="empty-inline">{documentsCopy.inventory.empty}</div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{documentsCopy.table.name}</th>
                  <th>{documentsCopy.table.type}</th>
                  <th>{documentsCopy.table.size}</th>
                  <th>{documentsCopy.table.status}</th>
                  <th>{documentsCopy.table.chunks}</th>
                  <th>{documentsCopy.table.updated}</th>
                  <th>{documentsCopy.table.action}</th>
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
                        {document.indexed ? documentsCopy.status.indexed : documentsCopy.status.pending}
                      </span>
                    </td>
                    <td>{document.chunk_count}</td>
                    <td>{formatDate(document.modified_at, language)}</td>
                    <td>
                      <button
                        className="icon-button"
                        title={documentsCopy.actions.deleteTitle}
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              `${documentsCopy.confirmations.deletePrefix}${document.source_name}${documentsCopy.confirmations.deleteSuffix}`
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
