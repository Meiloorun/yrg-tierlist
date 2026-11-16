import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { hashPassword } from '../src/lib/server/password.ts';

try {
  let password;
  if (process.stdin.isTTY) {
    const muted = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
    const reader = createInterface({ input: process.stdin, output: muted, terminal: true });
    reader.on('SIGINT', () => { reader.close(); process.exit(130); });
    try {
      process.stdout.write('Password (hidden): ');
      password = await reader.question('');
      process.stdout.write('\nConfirm password (hidden): ');
      const confirmation = await reader.question('');
      process.stdout.write('\n');
      if (password !== confirmation) throw new Error('Passwords do not match.');
    } finally { reader.close(); }
  } else {
    let input = '';
    for await (const chunk of process.stdin) input += chunk;
    password = input.replace(/\r?\n$/, '');
  }
  console.log(await hashPassword(password));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
