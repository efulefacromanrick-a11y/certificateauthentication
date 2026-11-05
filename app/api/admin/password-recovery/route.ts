import { NextRequest } from 'next/server';
import { isAdmin, getCurrentUserId } from '@/app/lib/auth';
import { startAdminPasswordRecovery } from '@/app/lib/registration';
import { checkRateLimit, clientAddress, requestId, securityHeaders } from '@/app/lib/security/request';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const traceId = requestId(request);
  const address = clientAddress(request);
  const limit = checkRateLimit(`admin-password-recovery:${address}`, 10);
  if (!limit.allowed) return new Response(JSON.stringify({ error: 'Too many recovery requests. Please wait before trying again.' }), { status: 429, headers: securityHeaders(traceId, limit.retryAfter) });

  if (!(await isAdmin())) return new Response(JSON.stringify({ error: 'Administrator access required.' }), { status: 403, headers: securityHeaders(traceId) });
  const adminId = await getCurrentUserId();
  if (!adminId) return new Response(JSON.stringify({ error: 'Administrator session has expired. Sign in again.' }), { status: 401, headers: securityHeaders(traceId) });

  try {
    const body = await request.json();
    if (body?.identity_confirmed !== true) {
      return new Response(JSON.stringify({ error: 'Confirm that you have verified the candidate’s identity before issuing a recovery code.' }), { status: 400, headers: securityHeaders(traceId) });
    }
    const result = await startAdminPasswordRecovery(body?.user_id, adminId, traceId);
    return new Response(JSON.stringify(result), { status: 201, headers: securityHeaders(traceId) });
  } catch (error) {
    console.error(`[admin-password-recovery] ${traceId}`, error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unable to issue a recovery code.' }), { status: 422, headers: securityHeaders(traceId) });
  }
}
