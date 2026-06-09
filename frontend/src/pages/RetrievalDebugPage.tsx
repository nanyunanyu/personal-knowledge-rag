import { FormEvent, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Search } from "lucide-react";

import { searchRetrieval } from "../api/client";
import { retrievalDefaultQueries, type Language, type RetrievalCopy } from "../uiCopy";

export function RetrievalDebugPage({ copy, language }: { copy: RetrievalCopy; language: Language }) {
  const [query, setQuery] = useState(copy.defaultQuery);
  const [topK, setTopK] = useState(5);
  const [sourceType, setSourceType] = useState("");

  const searchMutation = useMutation({ mutationFn: searchRetrieval });

  useEffect(() => {
    const defaultQueries = Object.values(retrievalDefaultQueries);
    setQuery((current) => (defaultQueries.includes(current) ? copy.defaultQuery : current));
  }, [copy.defaultQuery]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;
    searchMutation.mutate({ query: query.trim(), top_k: topK, source_type: sourceType || undefined });
  }

  const items = searchMutation.data?.items ?? [];

  return (
    <section className="page-stack">
      <form className="surface retrieval-console" onSubmit={handleSubmit}>
        <div>
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2>{copy.title}</h2>
          <p className="muted">{copy.description}</p>
        </div>
        <div className="query-row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.queryPlaceholder} />
          <button className="button primary" disabled={searchMutation.isPending} type="submit">
            <Search size={16} aria-hidden="true" />
            {copy.search}
          </button>
        </div>
        <div className="control-row">
          <label>
            {copy.topK}
            <input min={1} max={20} type="number" value={topK} onChange={(event) => setTopK(Number(event.target.value))} />
          </label>
          <label>
            {copy.sourceType}
            <select value={sourceType} onChange={(event) => setSourceType(event.target.value)}>
              <option value="">{copy.allSources}</option>
              <option value="pdf">{copy.sourceOptions.pdf}</option>
              <option value="markdown">{copy.sourceOptions.markdown}</option>
              <option value="text">{copy.sourceOptions.text}</option>
            </select>
          </label>
        </div>
      </form>

      {searchMutation.isError ? <div className="alert danger">{copy.states.error}</div> : null}

      <div className="results-list">
        {searchMutation.isPending ? <div className="surface empty-inline">{copy.states.loading}</div> : null}
        {searchMutation.isSuccess && items.length === 0 ? <div className="surface empty-inline">{copy.states.empty}</div> : null}
        {items.map((item, index) => (
          <article className="surface result-card" key={item.chunk_id}>
            <div className="result-rank">#{index + 1}</div>
            <div className="result-body">
              <div className="result-meta">
                <span className="pill success">
                  {copy.score} {item.score?.toFixed(3) ?? "-"}
                </span>
                <span>{item.source_name}</span>
                {item.page ? (
                  <span>
                    {copy.pagePrefix}
                    {item.page}
                    {copy.pageSuffix}
                  </span>
                ) : null}
                {item.heading ? <span>{item.heading}</span> : null}
              </div>
              <p>{item.text}</p>
              <details>
                <summary>{copy.metadata}</summary>
                <pre>{JSON.stringify(item, null, 2)}</pre>
              </details>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
