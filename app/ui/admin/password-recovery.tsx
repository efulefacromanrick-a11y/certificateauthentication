'use client';

import { useState } from 'react';

export default function PasswordRecovery({ userId }: { userId: string }) {
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recovery, setRecovery] = useState<{ code: string; link: string } | null>(null);

  async function issueCode() {
    setBusy(true);
    setError('');
    setRecovery(null);
    try {
      const response = await fetch('/api/admin/password-recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, identity_confirmed: identityConfirmed }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to issue a recovery code.');
      setRecovery({
        code: body.code,
        link: `${window.location.origin}/forgot-password?recovery_id=${encodeURIComponent(body.recovery_id)}`,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to issue a recovery code.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-w-64 space-y-2">
      {!recovery ? <>
        <label className="flex items-start gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={identityConfirmed}
            onChange={(event) => setIdentityConfirmed(event.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-sky-600"
          />
          I verified this candidate&apos;s identity in person.
        </label>
        <button
          type="button"
          disabled={!identityConfirmed || busy}
          onClick={issueCode}
          className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Generating…' : 'Generate recovery code'}
        </button>
        {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      </> : <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
        <p className="font-semibold">Give both items directly to the verified candidate. Code expires in 10 minutes.</p>
        <p>Recovery code: <strong className="font-mono text-sm">{recovery.code}</strong></p>
        <a href={recovery.link} className="break-all font-medium text-sky-800 underline">Open password reset page</a>
        <button type="button" onClick={() => { setRecovery(null); setIdentityConfirmed(false); }} className="block font-medium text-slate-700 underline">
          Close
        </button>
      </div>}
    </div>
  );
}
