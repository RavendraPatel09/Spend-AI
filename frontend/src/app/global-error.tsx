'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          backgroundColor: '#F6F3EE',
          color: '#1C1917',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            maxWidth: '420px',
            width: '100%',
            background: '#FFFEFB',
            border: '1px solid #DED8CE',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '22px', marginBottom: '8px' }}>Application error</h1>
          <p style={{ fontSize: '14px', color: '#57534E', marginBottom: '20px' }}>
            SpendWise AI encountered a critical error. Please reload to continue.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: '#1B4332',
              color: '#FFFEFB',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 18px',
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
