
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: Fetch purchase orders based on the logged-in user's role
export async function GET() {
  try {
    const user = await requireUser();

    let result;

    if (user.isApprover) {
      result = await query(
        `SELECT po.*, u.full_name AS creator_name
         FROM purchase_orders po
         JOIN users u ON u.id = po.creator_id
         WHERE po.status = 'SUBMITTED'
            OR po.creator_id = $1
         ORDER BY po.created_at DESC`,
        [user.id]
      );
    } else {
      result = await query(
        `SELECT po.*, u.full_name AS creator_name
         FROM purchase_orders po
         JOIN users u ON u.id = po.creator_id
         WHERE po.creator_id = $1
         ORDER BY po.created_at DESC`,
        [user.id]
      );
    }

    return NextResponse.json({ purchaseOrders: result.rows });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.error('Fetch purchase orders error:', error);

    return NextResponse.json(
      { error: 'Unable to fetch purchase orders' },
      { status: 500 }
    );
  }
}

// POST: Create a new draft purchase order
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();

    if (!user.isCreator) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    const poNumber =
      typeof body.poNumber === 'string' ? body.poNumber.trim() : '';
    const vendorName =
      typeof body.vendorName === 'string' ? body.vendorName.trim() : '';
    const poDate =
      typeof body.poDate === 'string' ? body.poDate : '';
    const totalRupees = Number(body.poTotal);

    if (
      !poNumber ||
      !vendorName ||
      !poDate ||
      !Number.isFinite(totalRupees) ||
      totalRupees <= 0 ||
      !Number.isSafeInteger(Math.round(totalRupees * 100))
    ) {
      return NextResponse.json(
        { error: 'Valid PO number, date, vendor and positive total are required' },
        { status: 400 }
      );
    }

    const date = new Date(`${poDate}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== poDate
    ) {
      return NextResponse.json(
        { error: 'Invalid PO date. Use YYYY-MM-DD format' },
        { status: 400 }
      );
    }

    const totalPaise = Math.round(totalRupees * 100);

    const result = await query(
      `INSERT INTO purchase_orders
         (po_number, po_date, vendor_name, po_total_paise, status, creator_id)
       VALUES ($1, $2, $3, $4, 'DRAFT', $5)
       RETURNING *`,
      [poNumber, poDate, vendorName, totalPaise, user.id]
    );

    return NextResponse.json(
      { message: 'Draft purchase order created', purchaseOrder: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (error instanceof Error && 'code' in error && error.code === '23505') {
      return NextResponse.json(
        { error: 'This PO number already exists' },
        { status: 409 }
      );
    }

    console.error('Create purchase order error:', error);

    return NextResponse.json(
      { error: 'Unable to create purchase order' },
      { status: 500 }
    );
  }
}
