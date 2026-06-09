import { FormEvent, useState } from "react";
import { MessageSquareText, Quote } from "lucide-react";

import type { ChatCopy } from "../uiCopy";

export function ChatPage({ copy }: { copy: ChatCopy }) {
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) return;
    setMessage("");
  }

  return (
    <section className="two-column-page">
      <div className="surface chat-surface">
        <div className="empty-state editorial">
          <MessageSquareText size={36} aria-hidden="true" />
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
        </div>
        <form className="composer-shell" aria-label={copy.composerInputLabel} onSubmit={handleSubmit}>
          <textarea
            aria-label={copy.composerInputLabel}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={copy.composerPlaceholder}
            rows={1}
          />
          <button type="submit" disabled={!message.trim()}>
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
        <p className="muted">{copy.sourcesDescription}</p>
      </aside>
    </section>
  );
}
