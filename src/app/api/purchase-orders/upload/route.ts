
import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { uploadPdfToStorage } from '@/lib/storage';

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();

    if (!user.isCreator) {
      return NextResponse.json(
        { error: 'Only creators can upload purchase order PDFs' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const poId = formData.get('poId');

    if (!(file instanceof File) || typeof poId !== 'string' || !poId) {
      return NextResponse.json(
        { error: 'Please provide a PDF file and PO ID' },
        { status: 400 }
      );
    }

    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { error: 'Only PDF files are allowed' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'PDF must be smaller than 10 MB and cannot be empty' },
        { status: 400 }
      );
    }

    const result = await query(
      `SELECT creator_id, status
       FROM purchase_orders
       WHERE id = $1`,
      [poId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 });
    }

    const po = result.rows[0];

    if (po.creator_id !== user.id) {
      return NextResponse.json({ error: 'You cannot upload to this purchase order' }, { status: 403 });
    }

    if (!['DRAFT', 'REJECTED'].includes(po.status)) {
      return NextResponse.json(
        { error: 'PDF can only be uploaded to draft or rejected purchase orders' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const storagePath = await uploadPdfToStorage(buffer, file.name, user.id);

    await query(
      `UPDATE purchase_orders
       SET pdf_storage_path = $1,
           pdf_original_name = $2,
           updated_at = NOW()
       WHERE id = $3`,
      [storagePath, file.name, poId]
    );

    return NextResponse.json({
      message: 'PDF uploaded successfully',
      filename: file.name,
    });
  } catch (error) {
    console.error('PDF upload error:', error);

    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Please log in' }, { status: 401 });
    }

    return NextResponse.json({ error: 'PDF upload failed' }, { status: 500 });
  }
}
