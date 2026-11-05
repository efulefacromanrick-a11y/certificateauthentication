'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function IssueRegisteredCandidate({ userId }: { userId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function issue() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/certs/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to issue certificate.');
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to issue certificate.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={busy}
        onClick={issue}
        className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:cursor-wait disabled:opacity-50"
      >
        {busy ? 'Issuing…' : 'Issue certificate'}
      </button>
      {error && <p role="alert" className="max-w-48 text-xs text-rose-700">{error}</p>}
    </div>
  );
}
