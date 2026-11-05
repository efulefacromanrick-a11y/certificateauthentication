'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import sql from './postgres';
import bcrypt from 'bcrypt';
import { clearSession, getCurrentUserId, setSession, isAdmin } from './auth';
import { revokeCertificate } from './certificates';

export async function login(formData: FormData) {
  const identifier = z.string().trim().min(3).max(254).safeParse(formData.get('identifier'));
  const password = z.string().min(6).safeParse(formData.get('password'));
  if (!identifier.success || !password.success) redirect('/login?error=Invalid%20sign-in%20details');

  const normalizedIdentifier = identifier.data.toLowerCase();
  const normalizedPhone = identifier.data.replace(/[\s()-]/g, '');
  const users = await sql`
    SELECT id, password, role, status FROM users
    WHERE lower(email) = ${normalizedIdentifier}
       OR lower(username) = ${normalizedIdentifier}
       OR phone_e164 = ${normalizedPhone}
    LIMIT 1
  `;
  const valid = users.length > 0 && users[0].status === 'active' && await bcrypt.compare(password.data, users[0].password);
  if (!valid) redirect('/login?error=Invalid%20sign-in%20details');
  await setSession(users[0].id);
  const next = z.string().refine((value) => value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')).safeParse(formData.get('next'));
  const defaultPath = users[0].role === 'admin' ? '/dashboard' : '/my-certificates';
  const requestedPath = next.success ? next.data : defaultPath;
  redirect(users[0].role === 'admin' || requestedPath === '/my-certificates' ? requestedPath : '/my-certificates');
}

export async function signup(formData: FormData) {
  const name = z.string().trim().min(2).max(255).safeParse(formData.get('name'));
  const email = z.string().email().safeParse(formData.get('email'));
  const password = z.string().min(8).max(128).safeParse(formData.get('password'));
  if (!name.success || !email.success || !password.success) redirect('/signup?error=Invalid signup details');
  const normalizedEmail = email.data.toLowerCase();
  if ((await sql`SELECT id FROM users WHERE email = ${normalizedEmail} LIMIT 1`).length) redirect('/signup?error=Email already registered');
  const hash = await bcrypt.hash(password.data, 12);
  const rows = await sql`INSERT INTO users (name, email, password, role) VALUES (${name.data}, ${normalizedEmail}, ${hash}, 'citizen') RETURNING id`;
  await setSession(rows[0].id);
  redirect('/my-certificates');
}

export async function logout() {
  await clearSession();
  redirect('/login');
}

export async function revokeCertificateAction(formData: FormData) {
  if (!(await isAdmin())) redirect('/login');
  const id = z.string().uuid().parse(formData.get('id'));
  const reason = z.string().max(280).optional().parse(formData.get('reason') || undefined);
  const revoked = await revokeCertificate(id, reason);
  if (!revoked) throw new Error('Certificate not found or already revoked.');
  revalidatePath('/dashboard/certificates');
}
