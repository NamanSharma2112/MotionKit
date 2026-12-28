"use client";

import { useEffect } from "react";

/* Last resort: the root layout itself failed, so this page brings its own
   document and styles and imports nothing that might be the broken part. */
const css = `
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; font: 16px/1.6 system-ui, sans-serif; color: #0b0b0c; background: #fff; text-align: center; }
  h1 { margin: 0 0 8px; font-size: 28px; line-height: 1.2; }
  p { margin: 0 0 24px; color: #5c5c63; }
  button { font: inherit; font-weight: 500; padding: 10px 18px; border: 0; border-radius: 10px; background: #1f6bff; color: #fff; cursor: pointer; }
  @media (prefers-color-scheme: dark) { body { color: #f4f4f5; background: #0b0b0c; } p { color: #a1a1aa; } }
`;

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <html lang="en">
      <body>
        <title>Something went wrong — MotionKit</title>
        <style>{css}</style>
        <main>
          <h1>MotionKit couldn’t load</h1>
          <p>Try again. If it keeps happening, reload the page.</p>
          <button type="button" onClick={() => retry()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
