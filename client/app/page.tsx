import ChatWindow from '@/components/ChatWindow';

export default function Home() {
  return (
    <main
      style={{
        minHeight: '100vh',
        background:
          'linear-gradient(135deg, #fce4ec 0%, #f3e5f5 30%, #e3f2fd 60%, #e8f5e9 100%)',
        padding: '28px 32px',
        boxSizing: 'border-box',
        fontFamily: "'Nunito', sans-serif",
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative background blobs */}
      <div
        style={{
          position: 'fixed',
          top: -80,
          left: -80,
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: 'rgba(255,182,193,0.3)',
          filter: 'blur(60px)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'fixed',
          bottom: -60,
          right: -60,
          width: 250,
          height: 250,
          borderRadius: '50%',
          background: 'rgba(179,229,252,0.35)',
          filter: 'blur(50px)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'fixed',
          top: '40%',
          left: '45%',
          width: 200,
          height: 200,
          borderRadius: '50%',
          background: 'rgba(200,230,201,0.3)',
          filter: 'blur(40px)',
          pointerEvents: 'none',
        }}
      />

      {/* Header */}
      <div
        style={{
          textAlign: 'center',
          marginBottom: '28px',
          position: 'relative',
        }}
      >
        <div
          style={{
            fontSize: '13px',
            fontWeight: 800,
            letterSpacing: '0.15em',
            color: '#c084fc',
            textTransform: 'uppercase',
            marginBottom: '6px',
          }}
        >
          ✨ live demo
        </div>
        <h1
          style={{
            fontSize: 'clamp(24px, 3vw, 36px)',
            fontWeight: 900,
            margin: 0,
            background: 'linear-gradient(135deg, #f472b6, #a78bfa, #60a5fa)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.02em',
          }}
        >
          Message App
        </h1>
        <p
          style={{
            color: '#999',
            fontSize: '13px',
            fontWeight: 600,
            marginTop: '6px',
          }}
        >
          messages flow through API Gateway → Lambda → DynamoDB in real-time
        </p>
      </div>

      {/* Chat windows */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          height: 'calc(100vh - 160px)',
          maxWidth: '1100px',
          margin: '0 auto',
        }}
      >
        <ChatWindow
          user='alice'
          peer='bob'
          theme={{
            bubble: '#f472b6',
            bubbleText: 'white',
            header: 'linear-gradient(135deg, #f9a8d4, #c084fc)',
            headerText: 'white',
            avatar: 'linear-gradient(135deg, #f9a8d4, #f472b6)',
            emoji: '🌸',
            glow: '#f472b6',
          }}
        />
        <ChatWindow
          user='bob'
          peer='alice'
          theme={{
            bubble: '#34d399',
            bubbleText: 'white',
            header: 'linear-gradient(135deg, #6ee7b7, #3b82f6)',
            headerText: 'white',
            avatar: 'linear-gradient(135deg, #6ee7b7, #34d399)',
            emoji: '🌿',
            glow: '#34d399',
          }}
        />
      </div>

      {/* Footer hint */}
      <div
        style={{
          textAlign: 'center',
          marginTop: '16px',
          fontSize: '11px',
          color: '#bbb',
          fontWeight: 700,
        }}
      >
        press Enter or 🚀 to send · polls every 3s for new messages
      </div>
    </main>
  );
}
