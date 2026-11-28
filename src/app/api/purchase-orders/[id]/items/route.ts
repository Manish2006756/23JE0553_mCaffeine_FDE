/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { requireUser } from '@/lib/auth';

type RouteContext = {
  params: { id: string };
};

type LineItem = {
  sku: string;
  description: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
};

export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const user = await requireUser();

    const poResult = await query(
      'SELECT creator_id FROM purchase_orders WHERE id = $1',
      [params.id]
    );

    const po = poResult.rows[0];

    if (!po) {
      return NextResponse.json({ error: 'PO not found' }, { status: 404 });
    }

    if (po.creator_id !== user.id && !user.isApprover) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const result = await query(
      `SELECT id, line_index, sku, description, quantity,
              unit_price_paise, line_total_paise
       FROM po_line_items
       WHERE po_id = $1
       ORDER BY line_index`,
      [params.id]
    );

    return NextResponse.json({ items: result.rows });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.error('Fetch line items error:', error);
    return NextResponse.json({ error: 'Unable to fetch line items' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const user = await requireUser();

    if (!user.isCreator) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: 'At least one line item is required' },
        { status: 400 }
      );
    }

    const items: LineItem[] = body.items.map((item: any): LineItem => {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice <= 0
      ) {
        throw new Error('INVALID_ITEM');
      }

      return {
        sku: String(item.sku || '').trim(),
        description: String(item.description || '').trim(),
        quantity,
        unitPricePaise: Math.round(unitPrice * 100),
        lineTotalPaise: Math.round(quantity * unitPrice * 100),
      };
    });

    if (items.some((item: LineItem) => !item.description)) {
      return NextResponse.json(
        { error: 'Every line item needs a description' },
        { status: 400 }
      );
    }

    const totalPaise = items.reduce(
      (sum: number, item: LineItem) => sum + item.lineTotalPaise,
      0
    );

    await withTransaction(async client => {
      const poResult = await client.query(
        'SELECT * FROM purchase_orders WHERE id = $1 FOR UPDATE',
        [params.id]
      );

      const po = poResult.rows[0];

      if (!po) {
        throw new Error('NOT_FOUND');
      }

      if (po.creator_id !== user.id) {
        throw new Error('FORBIDDEN');
      }

      if (!['DRAFT', 'REJECTED'].includes(po.status)) {
        throw new Error('INVALID_STATUS');
      }

      if (Math.abs(totalPaise - Number(po.po_total_paise)) > 100) {
        throw new Error('TOTAL_MISMATCH');
      }

      await client.query(
        'DELETE FROM po_line_items WHERE po_id = $1',
        [params.id]
      );

      for (let i = 0; i < items.length; i++) {
        const item = items[i];

        await client.query(
          `INSERT INTO po_line_items
           (po_id, line_index, sku, description, quantity,
            unit_price_paise, line_total_paise)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            params.id,
            i + 1,
            item.sku || null,
            item.description,
            item.quantity,
            item.unitPricePaise,
            item.lineTotalPaise,
          ]
        );
      }
    });

    return NextResponse.json({
      message: 'Line items saved successfully',
      itemCount: items.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';

    if (message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'PO not found' }, { status: 404 });
    }

    if (message === 'INVALID_STATUS') {
      return NextResponse.json({ error: 'PO cannot be edited in its current status' }, { status: 409 });
    }

    if (message === 'TOTAL_MISMATCH') {
      return NextResponse.json({ error: 'Line item total does not match PO total (tolerance ₹1)' }, { status: 400 });
    }

    if (message === 'INVALID_ITEM') {
      return NextResponse.json({ error: 'Invalid quantity or unit price' }, { status: 400 });
    }

    console.error('Save line items error:', error);
    return NextResponse.json({ error: 'Unable to save line items' }, { status: 500 });
  }
}
