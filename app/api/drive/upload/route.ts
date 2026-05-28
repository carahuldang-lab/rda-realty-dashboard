import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ensureFolder, uploadBuffer } from '@/lib/drive';

/**
 * POST /api/drive/upload
 * multipart/form-data:
 *   file:          File (PDF/image/video)
 *   project_id:    uuid (optional)
 *   builder_name:  string (optional — used if no project_id)
 *   resource_type: 'brochure'|'video'|'floor_plan'|'price_sheet'|'virtual_tour'|'image'|'other'
 *   title:         string
 *   description:   string (optional)
 *
 * Stores into Drive: /Resources/{builder_or_project}/{file_name}
 * Inserts a row in `resources` table.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const form = await req.formData();
    const file = form.get('file') as File | null;
    const project_id = (form.get('project_id') as string) || null;
    const builder_name = (form.get('builder_name') as string) || null;
    const resource_type = (form.get('resource_type') as string) || 'other';
    const title = (form.get('title') as string) || file?.name || 'Untitled';
    const description = (form.get('description') as string) || null;

    if (!file) return NextResponse.json({ error: 'file is required' }, { status: 400 });

    // Determine the folder bucket — resolve builder name from project if needed.
    let bucketName = builder_name;
    if (project_id) {
      const { data: p } = await supabase.from('projects').select('builder_name').eq('id', project_id).single();
      bucketName = p?.builder_name || builder_name;
    }
    bucketName = bucketName || 'misc';

    const rootId = process.env.GOOGLE_DRIVE_RESOURCES_FOLDER_ID!;
    const folderId = await ensureFolder(bucketName, rootId);

    const buffer = Buffer.from(await file.arrayBuffer());
    const meta = await uploadBuffer({
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      buffer,
      parentFolderId: folderId,
    });

    const { data: inserted, error } = await supabase.from('resources').insert({
      project_id,
      builder_name: bucketName,
      resource_type: resource_type as any,
      title,
      description,
      drive_file_id: meta.id!,
      drive_url: meta.webViewLink!,
      thumbnail_url: meta.thumbnailLink || null,
      file_size_kb: meta.size ? Math.round(Number(meta.size) / 1024) : null,
      uploaded_by: user.id,
    } as any).select('*').single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ resource: inserted });
  } catch (err: any) {
    console.error('drive upload error', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}

// App Router route segment config (replaces deprecated `export const config`)
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
