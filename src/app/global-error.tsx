"use client";

/**
 * The last resort, for an error in the root layout itself (the nav, the
 * footer). It replaces the whole document, so it brings its own <html> and
 * cannot rely on the site's stylesheet or fonts.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          colorScheme: "light dark",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontWeight: 400, fontSize: 40, margin: 0 }}>yihan.dev broke</h1>
          <p style={{ opacity: 0.7, margin: "16px 0 24px" }}>Something failed to load. Trying again usually fixes it.</p>
          <button type="button" onClick={reset} style={{ font: "inherit", textDecoration: "underline", background: "none", border: 0, cursor: "pointer", color: "inherit" }}>
            try again
          </button>
        </div>
      </body>
    </html>
  );
}
