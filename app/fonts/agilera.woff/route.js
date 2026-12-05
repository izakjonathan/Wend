import {createDecipheriv} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

export const runtime = 'nodejs';
export const dynamic = 'force-static';

export async function GET() {
  const key = process.env.WORDWEAVE_WEBFONT_KEY;
  if (!key) return new Response(null, {status: 404});
  if (!/^[\da-f]{64}$/i.test(key)) throw new Error('Invalid Wordweave webfont configuration');

  // Generate the website asset at build time. The public source repo contains only ciphertext.
  const source = await readFile(join(process.cwd(), 'assets', 'agilera.woff.enc'));
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), source.subarray(0,12));
  decipher.setAuthTag(source.subarray(12,28));
  const font = Buffer.concat([decipher.update(source.subarray(28)), decipher.final()]);
  return new Response(font, {headers:{
    'Content-Type': 'font/woff',
    'Cache-Control': 'public, max-age=86400',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
  }});
}
