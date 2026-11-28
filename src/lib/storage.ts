
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseAdmin: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient {
  if (supabaseAdmin) return supabaseAdmin;

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set');
  }

  supabaseAdmin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return supabaseAdmin;
}

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'po-documents';

export async function uploadPdfToStorage(
  buffer: Buffer,
  originalFilename: string,
  userId: string
): Promise<string> {
  const safeName = originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${userId}/${Date.now()}_${safeName}`;

  const client = getSupabaseAdmin();

  const { error } = await client.storage.from(BUCKET).upload(storagePath, buffer, {
    contentType: 'application/pdf',
    upsert: false,
  });

  if (error) {
    console.error(`[${new Date().toISOString()}] Storage upload failed:`, error.message);
    throw new Error('Failed to store PDF in cloud storage');
  }

  return storagePath;
}

export async function getSignedPdfUrl(
  storagePath: string,
  expiresInSeconds = 300
): Promise<string> {
  const client = getSupabaseAdmin();

  const { data, error } = await client.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    console.error(`[${new Date().toISOString()}] Signed URL failed:`, error?.message);
    throw new Error('Failed to generate PDF access link');
  }

  return data.signedUrl;
}
