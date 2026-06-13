'use client';

import { useState, useEffect, useRef } from 'react';
import { Message, User } from '@/lib/types';
import { sendMessage, getUnread, markRead } from '@/lib/api';

interface Props {
  user: User;
  peer: User;
  theme: {
    bubble: string;
    bubbleText: string;
    header: string;
    headerText: string;
    avatar: string;
    emoji: string;
    glow: string;
  };
}

export default function ChatWindow({ user, peer, theme }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [pulse, setPulse] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // ── Polling loop ──────────────────────────────────────
  useEffect(() => {
    const poll = async () => {
      try {
        const { messages: unread } = await getUnread(user);
        if (!unread || unread.length === 0) return;

        setPulse(true);
        setTimeout(() => setPulse(false), 600);

        for (const msg of unread) {
          await markRead(msg.messageId, user, msg.PK, msg.SK);
          setMessages((prev) => {
            if (prev.find((m) => m.messageId === msg.messageId)) return prev;
            return [...prev, { ...msg, status: 'READ' }];
          });
        }
      } catch (err) {
        console.error('Poll error:', err);
      }
    };

    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, [user]);

  // ── Auto scroll ───────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Send ──────────────────────────────────────────────
  const handleSend = async () => {
    if (!draft.trim() || sending) return;
    setSending(true);

    const optimistic: Message = {
      messageId: `optimistic-${Date.now()}`,
      PK: `CONV#${[user, peer].sort().join('#')}`,
      SK: new Date().toISOString(),
      senderId: user,
      receiverId: peer,
      content: draft,
      status: 'PENDING',
      serverTs: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setDraft('');

    try {
      const result = await sendMessage(user, peer, optimistic.content);
      setMessages((prev) =>
        prev.map((m) =>
          m.messageId === optimistic.messageId
            ? {
                ...optimistic,
                messageId: result.messageId,
                SK: result.serverTs + '#' + result.messageId,
                status: 'DELIVERED',
              }
            : m,
        ),
      );
    } catch {
      setMessages((prev) =>
        prev.filter((m) => m.messageId !== optimistic.messageId),
      );
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const statusIcon = (status: string) => {
    if (status === 'PENDING')
      return <span style={styles.statusBadge('#f9c74f')}>⏳ sending</span>;
    if (status === 'DELIVERED')
      return <span style={styles.statusBadge('#90e0ef')}>✓ sent</span>;
    if (status === 'READ')
      return <span style={styles.statusBadge('#caffbf')}>✓✓ read</span>;
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        borderRadius: '28px',
        overflow: 'hidden',
        boxShadow: `0 8px 40px ${theme.glow}44, 0 2px 12px rgba(0,0,0,0.08)`,
        border: `2.5px solid ${theme.glow}55`,
        background: '#fffdf9',
        fontFamily: "'Nunito', sans-serif",
        transition: 'box-shadow 0.3s',
        ...(pulse
          ? {
              boxShadow: `0 8px 48px ${theme.glow}88, 0 2px 12px rgba(0,0,0,0.08)`,
            }
          : {}),
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          background: theme.header,
          padding: '18px 22px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          borderBottom: '2px dashed rgba(255,255,255,0.4)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative circles */}
        <div
          style={{
            position: 'absolute',
            right: -20,
            top: -20,
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.12)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 20,
            top: 10,
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.08)',
          }}
        />

        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            background: theme.avatar,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            border: '3px solid rgba(255,255,255,0.6)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            flexShrink: 0,
          }}
        >
          {theme.emoji}
        </div>
        <div>
          <div
            style={{
              fontWeight: 800,
              fontSize: '16px',
              color: theme.headerText,
              textTransform: 'capitalize',
              letterSpacing: '0.02em',
            }}
          >
            {user}
          </div>
          <div
            style={{
              fontSize: '11px',
              color: `${theme.headerText}bb`,
              fontWeight: 600,
              marginTop: '1px',
            }}
          >
            chatting with {peer} ✨
          </div>
        </div>
        <div
          style={{
            marginLeft: 'auto',
            background: 'rgba(255,255,255,0.3)',
            borderRadius: '20px',
            padding: '4px 12px',
            fontSize: '10px',
            fontWeight: 700,
            color: theme.headerText,
            backdropFilter: 'blur(4px)',
          }}
        >
          🟢 online
        </div>
      </div>

      {/* ── Messages ── */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          background: 'linear-gradient(180deg, #fdf6ff 0%, #fffdf9 100%)',
        }}
      >
        {messages.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              color: '#ccc',
              fontSize: '13px',
              marginTop: '50px',
              fontWeight: 600,
            }}
          >
            <div style={{ fontSize: '40px', marginBottom: '10px' }}>💬</div>
            say hello to {peer}!
          </div>
        )}

        {messages.map((msg, i) => {
          const isMine = msg.senderId === user;
          return (
            <div
              key={msg.messageId}
              style={{
                display: 'flex',
                flexDirection: isMine ? 'row-reverse' : 'row',
                alignItems: 'flex-end',
                gap: '8px',
                animation: `popIn 0.25s cubic-bezier(0.34,1.56,0.64,1) forwards`,
                animationDelay: `${i * 0.02}s`,
                opacity: 0,
              }}
            >
              {/* Avatar dot */}
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: isMine ? theme.avatar : '#e8e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  flexShrink: 0,
                  border: '2px solid white',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
                }}
              >
                {isMine ? theme.emoji : peer === 'alice' ? '🌸' : '🌿'}
              </div>

              <div
                style={{
                  maxWidth: '68%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isMine ? 'flex-end' : 'flex-start',
                  gap: '4px',
                }}
              >
                <div
                  style={{
                    padding: '10px 16px',
                    borderRadius: isMine
                      ? '20px 20px 6px 20px'
                      : '20px 20px 20px 6px',
                    background: isMine ? theme.bubble : 'white',
                    color: isMine ? theme.bubbleText : '#444',
                    fontSize: '14px',
                    lineHeight: '1.5',
                    fontWeight: 500,
                    boxShadow: isMine
                      ? `0 4px 16px ${theme.glow}33`
                      : '0 2px 8px rgba(0,0,0,0.06)',
                    border: isMine ? 'none' : '1.5px solid #f0f0f0',
                    wordBreak: 'break-word',
                  }}
                >
                  {msg.content}
                </div>
                <div style={{ fontSize: '10px', fontWeight: 600 }}>
                  {statusIcon(msg.status)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* ── Input ── */}
      <div
        style={{
          padding: '14px 16px',
          background: 'white',
          borderTop: '2px solid #f5f0ff',
          display: 'flex',
          gap: '10px',
          alignItems: 'center',
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`message ${peer}... 💭`}
          disabled={sending}
          style={{
            flex: 1,
            background: '#faf5ff',
            border: `2px solid ${draft ? theme.glow + '88' : '#ede8f5'}`,
            borderRadius: '50px',
            padding: '11px 20px',
            color: '#333',
            fontSize: '13.5px',
            fontFamily: "'Nunito', sans-serif",
            fontWeight: 600,
            outline: 'none',
            transition: 'border-color 0.2s',
          }}
        />
        <button
          onClick={handleSend}
          disabled={sending || !draft.trim()}
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            background:
              sending || !draft.trim()
                ? '#f0eaf8'
                : `linear-gradient(135deg, ${theme.header}, ${theme.bubble})`,
            border: 'none',
            fontSize: '20px',
            cursor: sending || !draft.trim() ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow:
              sending || !draft.trim() ? 'none' : `0 4px 14px ${theme.glow}55`,
            transform: sending || !draft.trim() ? 'scale(0.95)' : 'scale(1)',
            transition: 'all 0.2s cubic-bezier(0.34,1.56,0.64,1)',
            flexShrink: 0,
          }}
        >
          {sending ? '⏳' : '🚀'}
        </button>
      </div>

      <style>{`
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.85) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
}

// Helper for status badge styles
const styles = {
  statusBadge: (color: string) => ({
    display: 'inline-block' as const,
    background: color + '33',
    color: '#666',
    fontSize: '10px',
    fontWeight: 700 as const,
    padding: '2px 8px',
    borderRadius: '20px',
    border: `1px solid ${color}66`,
  }),
};
