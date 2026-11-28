
import { NextRequest, NextResponse } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { requireUser } from '@/lib/auth';

type RouteContext = {
  params: { id: string };
};

export async function POST(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const user = await requireUser();
    const { id } = params;
    const body = await request.json();
    const action = body.action;
    const remark =
      typeof body.remark === 'string' ? body.remark.trim() : '';

    const allowedActions = ['SUBMIT', 'APPROVE', 'REJECT'];

    if (!allowedActions.includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    if (action === 'REJECT' && !remark) {
      return NextResponse.json(
        { error: 'A rejection reason is required' },
        { status: 400 }
      );
    }

    const result = await withTransaction(async (client) => {
      const poResult = await client.query(
        'SELECT * FROM purchase_orders WHERE id = $1 FOR UPDATE',
        [id]
      );

      const po = poResult.rows[0];

      if (!po) {
        throw new Error('NOT_FOUND');
      }

      // A user cannot approve or reject their own PO.
      if (
        (action === 'APPROVE' || action === 'REJECT') &&
        po.creator_id === user.id
      ) {
        throw new Error('SELF_APPROVAL');
      }

      if (action === 'SUBMIT') {
        if (!user.isCreator || po.creator_id !== user.id) {
          throw new Error('FORBIDDEN');
        }

        if (!['DRAFT', 'REJECTED'].includes(po.status)) {
          throw new Error('INVALID_STATUS');
        }

        await client.query(
          `UPDATE purchase_orders
           SET status = 'SUBMITTED', submitted_at = NOW(), updated_at = NOW()
           WHERE id = $1`,
          [id]
        );
      }

      if (action === 'APPROVE' || action === 'REJECT') {
        if (!user.isApprover) {
          throw new Error('FORBIDDEN');
        }

        if (po.status !== 'SUBMITTED') {
          throw new Error('INVALID_STATUS');
        }

        const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';

        await client.query(
          `UPDATE purchase_orders
           SET status = $1, updated_at = NOW()
           WHERE id = $2`,
          [newStatus, id]
        );
      }

      await client.query(
        `INSERT INTO action_history
         (po_id, user_id, username, action, remark)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, user.id, user.username, action, remark || null]
      );

      return {
        id,
        status:
          action === 'SUBMIT'
            ? 'SUBMITTED'
            : action === 'APPROVE'
              ? 'APPROVED'
              : 'REJECTED',
      };
    });

    return NextResponse.json({
      message: `Purchase order ${action.toLowerCase()} successful`,
      purchaseOrder: result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';

    if (message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (message === 'FORBIDDEN' || message === 'SELF_APPROVAL') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 });
    }

    if (message === 'INVALID_STATUS') {
      return NextResponse.json(
        { error: 'This action is not allowed for the current PO status' },
        { status: 409 }
      );
    }

    console.error('Purchase order workflow error:', error);

    return NextResponse.json(
      { error: 'Unable to process purchase order action' },
      { status: 500 }
    );
  }
}

// GET: Fetch one PO and its audit history
export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const user = await requireUser();

    const result = await query(
      `SELECT po.*, u.full_name AS creator_name
       FROM purchase_orders po
       JOIN users u ON u.id = po.creator_id
       WHERE po.id = $1`,
      [params.id]
    );

    const po = result.rows[0];

    if (!po) {
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404 }
      );
    }

    if (po.creator_id !== user.id && !user.isApprover) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const history = await query(
      `SELECT username, action, remark, created_at
       FROM action_history
       WHERE po_id = $1
       ORDER BY created_at ASC`,
      [params.id]
    );

    return NextResponse.json({ purchaseOrder: po, history: history.rows });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.error('Fetch purchase order error:', error);

    return NextResponse.json(
      { error: 'Unable to fetch purchase order' },
      { status: 500 }
    );
  }
}
