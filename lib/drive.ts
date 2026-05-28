/**
 * Server-side Google Drive helpers.
 * Uses a service account; never expose this from a client component.
 */
import { google } from 'googleapis';

function getAuth() {
  const b64 = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_B64;
  if (!b64) throw new Error('GOOGLE_DRIVE_SERVICE_ACCOUNT_B64 not set');
  const json = JSON.parse(Buffer.from(b64, 'base64').toString('utf-8'));
  return new google.auth.GoogleAuth({
    credentials: json,
    scopes: ['https://www.googleapis.com/auth/drive'],
  });
}

export function getDrive() {
  return google.drive({ version: 'v3', auth: getAuth() });
}

/** Ensure a sub-folder exists under `parentId`; returns the folder ID. */
export async function ensureFolder(name: string, parentId: string): Promise<string> {
  const drive = getDrive();
  const q = `name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' ` +
            `and '${parentId}' in parents and trashed = false`;
  const r = await drive.files.list({ q, fields: 'files(id, name)', pageSize: 1 });
  const existing = r.data.files?.[0]?.id;
  if (existing) return existing;
  const created = await drive.files.create({
    requestBody: { name, mimeType: 'application/vnd.google-apps.folder', parents: [parentId] },
    fields: 'id',
  });
  return created.data.id!;
}

/** Upload a buffer + return Drive file metadata. */
export async function uploadBuffer(opts: {
  name: string;
  mimeType: string;
  buffer: Buffer;
  parentFolderId: string;
}) {
  const drive = getDrive();
  const { Readable } = await import('node:stream');
  const stream = Readable.from(opts.buffer);

  const r = await drive.files.create({
    requestBody: { name: opts.name, parents: [opts.parentFolderId] },
    media: { mimeType: opts.mimeType, body: stream },
    fields: 'id, name, size, webViewLink, webContentLink, mimeType, thumbnailLink',
  });

  // Make the file publicly viewable by anyone with the link
  await drive.permissions.create({
    fileId: r.data.id!,
    requestBody: { role: 'reader', type: 'anyone' },
  });

  return r.data;
}
