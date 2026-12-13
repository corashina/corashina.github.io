import { useEffect, useRef, useState, type FormEvent, type JSX } from "react";
import { useLocale } from "../i18n/useLocale";
import { botReply, slopText } from "./slopText";
import { playBlip, playDing, unlockAudio } from "./sound";

type Message = { id: number; from: "bot" | "user"; text: string };

/** A fake AI chat: scripted replies, a typing indicator and letter-by-letter output. */
export function SlopChat(): JSX.Element {
  const locale = useLocale();
  const t = slopText(locale);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);

  // The greeting follows the language switch until the first question.
  useEffect(() => {
    setMessages((current) =>
      current.length <= 1 ? [{ id: 0, from: "bot", text: t.chatGreeting }] : current,
    );
  }, [t.chatGreeting]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, typing]);

  const streamReply = (full: string): void => {
    const id = (nextId.current += 1);
    setMessages((current) => [...current, { id, from: "bot", text: "" }]);
    const characters = Array.from(full);
    let shown = 0;
    const timer = window.setInterval(() => {
      shown += 2;
      if (shown % 4 === 0) playBlip();
      setMessages((current) =>
        current.map((message) => (message.id === id ? { ...message, text: characters.slice(0, shown).join("") } : message)),
      );
      if (shown >= characters.length) {
        window.clearInterval(timer);
        setTyping(false);
        playDing();
      }
    }, 30);
  };

  const send = (event: FormEvent): void => {
    event.preventDefault();
    const question = draft.trim();
    if (!question || typing) return;
    unlockAudio();
    const id = (nextId.current += 1);
    setMessages((current) => [...current, { id, from: "user", text: question }]);
    setDraft("");
    setTyping(true);
    // Pretend to think for a while.
    window.setTimeout(() => streamReply(botReply(question, locale)), 700 + Math.random() * 1200);
  };

  if (!open) {
    return (
      <button className="slop-chat-open" onClick={() => setOpen(true)} type="button">
        {t.chatOpen}
        <span className="slop-chat-badge">1</span>
      </button>
    );
  }

  return (
    <section aria-label={t.chatTitle} className="slop-chat">
      <header>
        <span className="slop-chat-avatar">🤖</span>
        <div>
          <strong>{t.chatTitle}</strong>
          <small>● {t.chatStatus}</small>
        </div>
        <button aria-label="×" onClick={() => setOpen(false)} type="button">
          ×
        </button>
      </header>
      <div className="slop-chat-list" ref={listRef}>
        {messages.map((message) => (
          <p className={`slop-chat-msg slop-chat-${message.from}`} key={message.id}>
            {message.text}
          </p>
        ))}
        {typing && messages[messages.length - 1]?.from === "user" && (
          <p className="slop-chat-msg slop-chat-bot slop-chat-typing">
            <span>●</span>
            <span>●</span>
            <span>●</span>
          </p>
        )}
      </div>
      <form onSubmit={send}>
        <input
          aria-label={t.chatPlaceholder}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t.chatPlaceholder}
          value={draft}
        />
        <button type="submit">{t.chatSend} 🚀</button>
      </form>
    </section>
  );
}
