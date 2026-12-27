"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="card space-y-4 text-center">
      <p>Something went wrong while loading this page.</p>
      <button className="btn-quiet" onClick={reset}>Try again</button>
    </div>
  );
}
