import postgres from 'postgres';

const args = process.argv.slice(2);
if (args[0] === '--') args.shift();
const [identifier, ...extraArgs] = args;
const normalizedIdentifier = identifier?.trim();
const isEmail = normalizedIdentifier && normalizedIdentifier.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedIdentifier);
const isUsername = normalizedIdentifier && normalizedIdentifier.length >= 3 && normalizedIdentifier.length <= 30 && /^[a-zA-Z0-9._-]+$/.test(normalizedIdentifier);
if (extraArgs.length || !normalizedIdentifier || (!isEmail && !isUsername)) {
  console.error('Usage: pnpm.cmd admin:set -- <registered-email-or-username>');
  process.exitCode = 1;
} else if (!process.env.POSTGRES_URL) {
  console.error('POSTGRES_URL is required. Add it to .env.local.');
  process.exitCode = 1;
} else {
  const sql = postgres(process.env.POSTGRES_URL, { ssl: 'require' });
  try {
    const [user] = await sql`
      UPDATE users
      SET role = 'admin'
      WHERE (lower(email) = lower(${normalizedIdentifier}) OR lower(username) = lower(${normalizedIdentifier}))
        AND status = 'active'
      RETURNING name, email, username, role
    `;

    if (!user) {
      const [existing] = await sql`
        SELECT status FROM users
        WHERE lower(email) = lower(${normalizedIdentifier}) OR lower(username) = lower(${normalizedIdentifier})
        LIMIT 1
      `;
      if (existing) throw new Error(`Account is ${existing.status}; only active accounts can be promoted.`);
      throw new Error('No account found for that email or username. Register the account before promoting it.');
    }

    console.log(`Administrator access confirmed for ${user.name} (${user.username || user.email}).`);
  } catch (error) {
    console.error(`Unable to set administrator: ${error instanceof Error ? error.message : 'Database operation failed.'}`);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}
