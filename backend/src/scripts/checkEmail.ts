import { verifyEmailConnection } from '../services/emailService.js';

/**
 * Safe read-only SMTP diagnostic script. Never prints passwords or credentials.
 */
async function main() {
  const result = await verifyEmailConnection();
  console.log('Email configured:', result.configured);
  console.log('SMTP provider:', result.provider);
  console.log('SMTP handshake OK:', result.ok);
  if (result.error) {
    console.error('SMTP error:', result.error);
    process.exit(1);
  }
}

void main();
