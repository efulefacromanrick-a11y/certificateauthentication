import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/lib/auth';
import { fetchStudentCertificates } from '@/app/lib/data';
import { logout } from '@/app/lib/actions';

export const dynamic = 'force-dynamic';

function formatDate(value: number) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value * 1000));
}

export default async function MyCertificatesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=%2Fmy-certificates');
  if (user.role === 'admin') redirect('/dashboard');

  const account = await fetchStudentCertificates(user.id);

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Student portal</p>
            <h1 className="mt-3 text-3xl font-semibold">My certificates</h1>
            <p className="mt-2 text-slate-300">Signed in as {user.name}.</p>
          </div>
          <form action={logout}>
            <button className="rounded-full border border-slate-700 px-5 py-2 text-sm font-semibold hover:border-sky-400">Sign out</button>
          </form>
        </header>

        {!account ? (
          <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold">No active candidate registration found</h2>
            <p className="mt-2 text-sm text-slate-300">This account does not currently have an active examination registration linked to it.</p>
          </section>
        ) : (
          <>
            <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-lg font-semibold">Candidate details</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <div><dt className="text-xs uppercase tracking-wide text-slate-400">Name</dt><dd className="mt-1">{account.candidate.full_name}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-slate-400">Examination number</dt><dd className="mt-1 font-mono">{account.candidate.candidate_number}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-slate-400">Examination</dt><dd className="mt-1">{account.candidate.examination_name} ({account.candidate.examination_year})</dd></div>
              </dl>
            </section>

            <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-lg font-semibold">Issued certificates</h2>
              {account.certificates.length ? (
                <ul className="mt-4 space-y-4">
                  {account.certificates.map((certificate) => (
                    <li key={certificate.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-700 p-4">
                      <div>
                        <h3 className="font-semibold">{certificate.certificate_title}</h3>
                        <p className="mt-1 text-sm text-slate-300">Certificate number: <span className="font-mono">{certificate.serial}</span></p>
                        <p className="mt-1 text-sm text-slate-400">Issued {formatDate(certificate.issued_at)}</p>
                        <p className="mt-2 text-sm font-semibold capitalize text-sky-300">{certificate.status}</p>
                      </div>
                      <Link
                        href={`/verify?id=${encodeURIComponent(certificate.id)}`}
                        className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
                      >
                        View certificate
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-300">Your registration is active, but no certificate has been issued yet. Contact your examination administrator.</p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
