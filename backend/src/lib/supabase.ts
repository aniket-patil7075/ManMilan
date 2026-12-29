import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';

let supabaseAdmin: SupabaseClient | null = null;

/**
 * Returns a lazy-initialized Supabase Admin client using the Service Role Key.
 * Returns null if SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!env.isSupabaseConfigured) {
    return null;
  }
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return supabaseAdmin;
}

export interface UploadMediaResult {
  url: string;
  storagePath: string;
}

/**
 * Uploads a media or attachment buffer to Supabase Storage and returns its public URL.
 */
export async function uploadMediaToSupabase(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  folder: 'avatars' | 'photos' | 'stories' | 'chat-attachments'
): Promise<UploadMediaResult> {
  const client = getSupabaseAdmin();
  if (!client) {
    throw new Error(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.'
    );
  }

  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${folder}/${Date.now()}-${sanitized}`;

  const { error } = await client.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .upload(storagePath, fileBuffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }

  const { data } = client.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  return {
    url: data.publicUrl,
    storagePath,
  };
}

/**
 * Removes an object from Supabase Storage when a user deletes a photo.
 */
export async function deleteMediaFromSupabase(storagePath: string): Promise<void> {
  const client = getSupabaseAdmin();
  if (!client || !storagePath) return;

  await client.storage.from(env.SUPABASE_STORAGE_BUCKET).remove([storagePath]);
}
