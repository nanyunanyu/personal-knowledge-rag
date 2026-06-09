import { FormEvent, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { MessageSquareText, Plus, Quote, Trash2 } from "lucide-react";

import { askChat, type RetrievedChunk } from "../api/client";
import { CHAT_HISTORY_STORAGE_KEY, type ChatCopy } from "../uiCopy";

type Turn = {
  question: string;
  answer: string;
  citations: RetrievedChunk[];
};

type Conversation = {
  id: string;
  title: string;
  turns: Turn[];
  createdAt: number;
  updatedAt: number;
};

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `c-${Date.now()}-${Math.round(Math.random() * 1e9)}`;
}

function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CHAT_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Conversation =>
        item && typeof item.id === "string" && Array.isArray(item.turns)
    );
  } catch {
    return [];
  }
}

function persistConversations(conversations: Conversation[]) {
  try {
    window.localStorage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage failures (private mode, quota) so chat keeps working in-session.
  }
}

export function ChatPage({ copy }: { copy: ChatCopy }) {
  const [message, setMessage] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    persistConversations(conversations);
  }, [conversations]);

  const activeConversation = conversations.find((item) => item.id === activeId) ?? null;
  const turns = activeConversation?.turns ?? [];
  const citations = turns.length > 0 ? turns[turns.length - 1].citations : [];

  const chatMutation = useMutation({
    mutationFn: ({
      conversationId: _conversationId,
      ...request
    }: {
      query: string;
      top_k: number;
      source_type?: string;
      conversationId: string;
    }) => askChat(request),
    onSuccess: (data, variables) => {
      const conversationId = variables.conversationId;
      const turn: Turn = {
        question: data.query,
        answer: data.answer,
        citations: data.citations
      };
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                title: conversation.turns.length === 0 ? data.query : conversation.title,
                turns: [...conversation.turns, turn],
                updatedAt: Date.now()
              }
            : conversation
        )
      );
    }
  });

  useEffect(() => {
    const node = threadRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [turns.length, chatMutation.isPending]);

  function startNewChat() {
    setActiveId(null);
    setMessage("");
    chatMutation.reset();
  }

  function deleteConversation(id: string) {
    setConversations((current) => current.filter((conversation) => conversation.id !== id));
    if (activeId === id) startNewChat();
  }

  function clearHistory() {
    if (!window.confirm(copy.confirmClear)) return;
    setConversations([]);
    startNewChat();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || chatMutation.isPending) return;

    let conversationId = activeId;
    if (!conversationId) {
      const now = Date.now();
      conversationId = createId();
      const conversation: Conversation = {
        id: conversationId,
        title: trimmed,
        turns: [],
        createdAt: now,
        updatedAt: now
      };
      setConversations((current) => [conversation, ...current]);
      setActiveId(conversationId);
    }

    chatMutation.mutate({ query: trimmed, top_k: 5, conversationId });
    setMessage("");
  }

  const hasConversation = turns.length > 0 || chatMutation.isPending;
  const orderedConversations = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <section className="three-column-page">
      <aside className="surface history-rail">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{copy.historyEyebrow}</p>
            <h2>{copy.historyTitle}</h2>
          </div>
          {conversations.length > 0 ? (
            <button className="link-button" type="button" onClick={clearHistory}>
              {copy.clearHistory}
            </button>
          ) : null}
        </div>
        <button className="button new-chat-button" type="button" onClick={startNewChat}>
          <Plus size={16} aria-hidden="true" />
          {copy.newChat}
        </button>
        {orderedConversations.length === 0 ? (
          <p className="muted">{copy.emptyHistory}</p>
        ) : (
          <ul className="history-list">
            {orderedConversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  className={conversation.id === activeId ? "history-item active" : "history-item"}
                  type="button"
                  onClick={() => {
                    setActiveId(conversation.id);
                    chatMutation.reset();
                  }}
                >
                  <span className="history-title">{conversation.title || copy.untitled}</span>
                  <span className="history-count">{conversation.turns.length}</span>
                </button>
                <button
                  className="icon-button history-delete"
                  type="button"
                  aria-label={copy.deleteConversation}
                  title={copy.deleteConversation}
                  onClick={() => deleteConversation(conversation.id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <div className="surface chat-surface">
        {hasConversation ? (
          <div className="chat-thread" ref={threadRef}>
            {turns.map((turn, index) => (
              <div className="chat-turn" key={index}>
                <p className="chat-question">
                  <span className="chat-role">{copy.youLabel}</span>
                  {turn.question}
                </p>
                <div className="chat-answer">
                  <span className="chat-role">{copy.answerLabel}</span>
                  <p>{turn.answer}</p>
                </div>
              </div>
            ))}
            {chatMutation.isPending ? <p className="chat-pending">{copy.thinking}</p> : null}
            {chatMutation.isError ? <div className="alert danger">{copy.error}</div> : null}
          </div>
        ) : (
          <div className="empty-state editorial">
            <MessageSquareText size={36} aria-hidden="true" />
            <p className="eyebrow">{copy.eyebrow}</p>
            <h2>{copy.title}</h2>
            <p>{copy.description}</p>
          </div>
        )}
        <form className="composer-shell" aria-label={copy.composerInputLabel} onSubmit={handleSubmit}>
          <textarea
            aria-label={copy.composerInputLabel}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder={copy.composerPlaceholder}
            rows={1}
          />
          <button type="submit" disabled={!message.trim() || chatMutation.isPending}>
            {copy.send}
          </button>
        </form>
      </div>

      <aside className="surface evidence-rail">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{copy.sourcesEyebrow}</p>
            <h2>{copy.sourcesTitle}</h2>
          </div>
          <Quote size={18} aria-hidden="true" />
        </div>
        {citations.length === 0 ? (
          <p className="muted">{copy.sourcesDescription}</p>
        ) : (
          <div className="citation-list">
            {citations.map((chunk, index) => (
              <article className="citation-card" key={chunk.chunk_id}>
                <div className="citation-meta">
                  <span className="pill success">[{index + 1}]</span>
                  <span>{chunk.source_name}</span>
                  {chunk.page ? <span>p.{chunk.page}</span> : null}
                  {chunk.heading ? <span>{chunk.heading}</span> : null}
                </div>
                <p>{chunk.text}</p>
              </article>
            ))}
          </div>
        )}
      </aside>
    </section>
  );
}
