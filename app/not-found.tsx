import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card space-y-4 text-center">
      <p>We couldn&apos;t find that page.</p>
      <Link href="/" className="btn-quiet">Back to games</Link>
    </div>
  );
}
