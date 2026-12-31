import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { initials, reason } from '../lib/format.js';

/**
 * Messages, from the Figma frames 12_Student_Message / 25_Instructor_Message.
 *
 * Everything on this screen comes from /messages: the list is the people this
 * account has actually exchanged messages with, the thread is the stored
 * conversation, Compose offers the real contacts the course links give you
 * (a teacher's enrolled students, a student's teachers), and Send writes a row
 * to the database.
 */

const POLL_MS = 20000;

function timeAgo(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d`;
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function dayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  if (same) return 'Today';
  const yesterday = new Date(today.getTime() - 86400000);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function Messages() {
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [compose, setCompose] = useState(false);
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const bodyRef = useRef(null);

  const loadThreads = useCallback(async (keepActive = true) => {
    try {
      const rows = await api.threads();
      const list = Array.isArray(rows) ? rows : [];
      setThreads(list);
      setActive((cur) => {
        if (keepActive && cur) {
          const still = list.find((t) => t.userId === cur.userId && t.role === cur.role);
          return still || cur;
        }
        return cur || (list[0] ? { userId: list[0].userId, role: list[0].role, name: list[0].name, subtitle: list[0].subtitle } : null);
      });
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadThreads(); }, [loadThreads]);

  useEffect(() => {
    api.contacts().then((rows) => setContacts(Array.isArray(rows) ? rows : [])).catch(() => setContacts([]));
  }, []);

  const loadConversation = useCallback(async (person) => {
    if (!person) { setMessages([]); return; }
    try {
      const rows = await api.conversation(person.role, person.userId);
      setMessages(Array.isArray(rows) ? rows : []);
    } catch (e) {
      setError(e.message);
      setMessages([]);
    }
  }, []);

  useEffect(() => {
    loadConversation(active);
    if (!active) return undefined;
    const id = setInterval(() => loadConversation(active), POLL_MS);
    return () => clearInterval(id);
  }, [active, loadConversation]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages]);

  const open = (person) => {
    setActive({ userId: person.userId ?? person.id, role: person.role, name: person.name, subtitle: person.subtitle });
    setCompose(false);
    setQ('');
    setMessages([]);
  };

  const send = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !active || sending) return;
    setSending(true);
    try {
      const saved = await api.sendMessage(active.userId, active.role, text);
      setMessages((cur) => [...cur, saved]);
      setDraft('');
      loadThreads();
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const shown = useMemo(
    () => threads.filter((t) => !q || (t.name || '').toLowerCase().includes(q.toLowerCase())),
    [threads, q]
  );

  const newContacts = useMemo(
    () => contacts.filter((c) => !threads.some((t) => t.userId === c.id && t.role === c.role)),
    [contacts, threads]
  );

  const days = useMemo(() => {
    const out = [];
    let last = null;
    messages.forEach((m) => {
      const label = dayLabel(m.createdAt);
      if (label !== last) { out.push({ label, at: m.id }); last = label; }
      out.push(m);
    });
    return out;
  }, [messages]);

  return (
    <div className="msgr">
      <aside className="msgr-list">
        <div className="msgr-listhead">
          <span className="msgr-listtitle">Message</span>
          <button type="button" className="msgr-compose" onClick={() => setCompose((v) => !v)}>+ Compose</button>
        </div>
        <div className="msgr-search">
          <img src="/icons/hdr-search.svg" alt="" width="12" />
          <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search messages" />
        </div>

        {compose && (
          <div className="msgr-contacts">
            <p className="msgr-contacts-head">Start a conversation</p>
            {newContacts.length === 0 && (
              <p className="msgr-empty">{contacts.length ? 'Everyone you can message is already in the list.' : 'Nobody to message yet. Students appear here once they enrol in your course.'}</p>
            )}
            {newContacts.map((c) => (
              <button type="button" key={`${c.role}-${c.id}`} className="msgr-row" onClick={() => open(c)}>
                <span className="msgr-av">{initials(c.name)}</span>
                <span className="msgr-meta">
                  <span className="msgr-line"><span className="msgr-name">{c.name}</span></span>
                  <span className="msgr-line"><span className="msgr-prev">{c.subtitle || c.role.toLowerCase()}</span></span>
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="msgr-rows">
          {loading && <p className="msgr-empty">Loading messages…</p>}
          {!loading && shown.length === 0 && (
            <p className="msgr-empty">{threads.length ? 'No conversation matches that search.' : 'No messages yet. Use Compose to write to someone.'}</p>
          )}
          {shown.map((t) => {
            const on = active && active.userId === t.userId && active.role === t.role;
            return (
              <button
                type="button"
                key={`${t.role}-${t.userId}`}
                className={`msgr-row ${on ? 'on' : ''}`}
                onClick={() => open(t)}
              >
                <span className="msgr-av">{initials(t.name)}</span>
                <span className="msgr-meta">
                  <span className="msgr-line">
                    <span className="msgr-name">{t.name}</span>
                    <span className="msgr-time">{timeAgo(t.lastAt)}</span>
                  </span>
                  <span className="msgr-line">
                    <span className="msgr-prev">{t.lastMessage}</span>
                    {t.unread > 0 && <span className="msgr-dot" />}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="msgr-thread">
        {!active && (
          <div className="msgr-blank">
            <p>Pick a conversation, or start one with Compose.</p>
          </div>
        )}

        {active && (
          <>
            <header className="msgr-head">
              <span className="msgr-av big">{initials(active.name)}</span>
              <span className="col" style={{ gap: 2 }}>
                <span className="msgr-title">{active.name}</span>
                <span className="msgr-status">{active.subtitle || (active.role === 'TEACHER' ? 'Instructor' : 'Student')}</span>
              </span>
              <button type="button" className="msgr-menu" aria-label="Conversation options">
                <img src="/icons/msg-dots.svg" alt="" width="16" />
              </button>
            </header>

            <div className="msgr-body" ref={bodyRef}>
              {messages.length === 0 && (
                <p className="msgr-empty">No messages yet. Write the first one below.</p>
              )}
              {days.map((item) => (
                item.label
                  ? <span className="msgr-day" key={`d-${item.at}-${item.label}`}>{item.label}</span>
                  : (
                    <div key={item.id} className={`msgr-msg ${item.mine ? 'me' : 'them'}`}>
                      {!item.mine && <span className="msgr-av sm">{initials(active.name)}</span>}
                      <p className="msgr-bubble">{item.body}</p>
                    </div>
                  )
              ))}
            </div>

            <form className="msgr-composer" onSubmit={send}>
              <div className="msgr-input">
                <img src="/icons/msg-pencil.svg" alt="" width="15" />
                <input
                  placeholder="Type your message"
                  aria-label="Type your message"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </div>
              <button type="submit" className="msgr-send" disabled={sending || !draft.trim()}>
                {sending ? 'Sending…' : 'Send'} <img src="/icons/msg-send.svg" alt="" width="15" />
              </button>
            </form>
          </>
        )}

        {error && <div className="alert alert-error msgr-error">{reason(error)}</div>}
      </section>
    </div>
  );
}
