/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';

interface User {
  id: string;
  username: string;
  fullName: string;
  isCreator: boolean;
  isApprover: boolean;
}

interface PurchaseOrder {
  id: string;
  po_number: string;
  po_date: string;
  vendor_name: string;
  po_total_paise: number;
  status: string;
  creator_id: string;
  creator_name: string;
}

interface LineItem {
  sku: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

const emptyLineItem = (): LineItem => ({
  sku: '',
  description: '',
  quantity: '1',
  unitPrice: '',
});

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [poNumber, setPoNumber] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [poDate, setPoDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [poTotal, setPoTotal] = useState('');

  const [editingPO, setEditingPO] = useState<string | null>(null);
  const [lineItems, setLineItems] = useState<LineItem[]>([
    emptyLineItem(),
  ]);

  async function loadOrders() {
    const response = await fetch('/api/purchase-orders');
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Could not load orders');
    }

    setOrders(data.purchaseOrders);
  }

  useEffect(() => {
    async function initialize() {
      try {
        const response = await fetch('/api/auth/me');

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch {
        // User is not logged in.
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  useEffect(() => {
    if (user) {
      loadOrders().catch((err) => setError(err.message));
    }
  }, [user]);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      setUser(data.user);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setOrders([]);
    setEditingPO(null);
  }

  async function createOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          poNumber,
          vendorName,
          poDate,
          poTotal: Number(poTotal),
        }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      setPoNumber('');
      setVendorName('');
      setPoTotal('');

      await loadOrders();
      setSuccess('Purchase order created successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create PO');
    } finally {
      setBusy(false);
    }
  }

  async function performAction(id: string, action: string) {
    let remark = '';

    if (action === 'REJECT') {
      const answer = prompt('Enter the reason for rejection:');
      if (!answer || !answer.trim()) return;
      remark = answer.trim();
    }

    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/purchase-orders/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, remark }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      await loadOrders();
      setSuccess(`Purchase order ${action.toLowerCase()} successful.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  async function openLineItems(poId: string) {
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/purchase-orders/${poId}/items`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not load line items');
      }

      if (data.items.length > 0) {
        setLineItems(
          data.items.map((item: any) => ({
            sku: item.sku || '',
            description: item.description || '',
            quantity: String(item.quantity),
            unitPrice: (
              Number(item.unit_price_paise) / 100
            ).toFixed(2),
          }))
        );
      } else {
        setLineItems([emptyLineItem()]);
      }

      setEditingPO(poId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load line items'
      );
    }
  }

  function updateLineItem(
    index: number,
    field: keyof LineItem,
    value: string
  ) {
    setLineItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addLineItem() {
    setLineItems((previous) => [...previous, emptyLineItem()]);
  }

  function removeLineItem(index: number) {
    setLineItems((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  async function saveLineItems(poId: string) {
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/purchase-orders/${poId}/items`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: lineItems.map((item) => ({
              sku: item.sku,
              description: item.description,
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not save line items');
      }

      setEditingPO(null);
      setSuccess(`${data.itemCount} line item(s) saved successfully.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save line items'
      );
    } finally {
      setBusy(false);
    }
  }

  async function uploadPdf(poId: string, file: File) {
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('poId', poId);

      const response = await fetch('/api/purchase-orders/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'PDF upload failed');
      }

      setSuccess('PDF uploaded successfully!');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'PDF upload failed'
      );
    } finally {
      setBusy(false);
    }
  }

  const money = (paise: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(Number(paise) / 100);

  const lineItemsTotal = lineItems.reduce((sum, item) => {
    const quantity = Number(item.quantity);
    const price = Number(item.unitPrice);

    if (
      Number.isFinite(quantity) &&
      Number.isFinite(price) &&
      quantity > 0 &&
      price > 0
    ) {
      return sum + quantity * price;
    }

    return sum;
  }, 0);

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center">
        Loading...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-stone-100 flex items-center justify-center p-5">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="text-3xl font-bold text-amber-800">
              mCaffeine
            </div>
            <p className="text-gray-500 mt-2">
              Purchase Order Management System
            </p>
          </div>

          <h1 className="text-2xl font-bold mb-2">Welcome back</h1>
          <p className="text-gray-500 mb-6">
            Sign in to continue to your dashboard.
          </p>

          {error && (
            <p className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">
              {error}
            </p>
          )}

          <form onSubmit={login} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Username
              </label>
              <input
                className="w-full border rounded-lg p-3"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Enter username"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Password
              </label>
              <input
                className="w-full border rounded-lg p-3"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter password"
              />
            </div>

            <button
              disabled={busy}
              className="w-full bg-amber-800 hover:bg-amber-900 text-white rounded-lg p-3 font-semibold disabled:opacity-50"
            >
              {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-xs text-gray-400 text-center mt-6">
            Secure Purchase Order Management
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-stone-100">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto p-5 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-amber-800">
              mCaffeine
            </h1>
            <p className="text-sm text-gray-500">
              Purchase Order Dashboard
            </p>
          </div>

          <div className="text-right">
            <p className="font-semibold">{user.fullName}</p>
            <p className="text-xs text-gray-500">
              {user.isCreator ? 'Creator' : ''}
              {user.isCreator && user.isApprover ? ' + ' : ''}
              {user.isApprover ? 'Approver' : ''}
            </p>
            <button
              onClick={logout}
              className="text-sm text-red-600 mt-1"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-5 md:p-8">
        {error && (
          <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-5">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-100 text-green-700 p-3 rounded-lg mb-5">
            {success}
          </div>
        )}

        {user.isCreator && (
          <section className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <h2 className="text-xl font-bold mb-5">
              Create Purchase Order
            </h2>

            <form
              onSubmit={createOrder}
              className="grid md:grid-cols-2 gap-4"
            >
              <input
                className="border rounded-lg p-3"
                placeholder="PO Number"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                required
              />

              <input
                className="border rounded-lg p-3"
                placeholder="Vendor Name"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                required
              />

              <input
                className="border rounded-lg p-3"
                type="date"
                value={poDate}
                onChange={(e) => setPoDate(e.target.value)}
                required
              />

              <input
                className="border rounded-lg p-3"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Total amount (₹)"
                value={poTotal}
                onChange={(e) => setPoTotal(e.target.value)}
                required
              />

              <button
                disabled={busy}
                className="md:col-span-2 bg-amber-800 text-white rounded-lg p-3 font-semibold disabled:opacity-50"
              >
                {busy ? 'Please wait...' : 'Create Draft PO'}
              </button>
            </form>
          </section>
        )}

        <section>
          <div className="flex justify-between items-center mb-5">
            <div>
              <h2 className="text-xl font-bold">Purchase Orders</h2>
              <p className="text-sm text-gray-500">
                {orders.length} purchase order(s)
              </p>
            </div>

            <button
              onClick={() =>
                loadOrders().catch((err) => setError(err.message))
              }
              className="border bg-white rounded-lg px-4 py-2"
            >
              Refresh
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center text-gray-500">
              No purchase orders found.
            </div>
          ) : (
            <div className="grid gap-4">
              {orders.map((po) => (
                <article
                  key={po.id}
                  className="bg-white rounded-xl shadow-sm p-5"
                >
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-lg">
                        {po.po_number}
                      </h3>
                      <p className="text-gray-600">{po.vendor_name}</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Created by: {po.creator_name}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-lg">
                        {money(po.po_total_paise)}
                      </p>

                      <span
                        className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${
                          po.status === 'APPROVED'
                            ? 'bg-green-100 text-green-700'
                            : po.status === 'REJECTED'
                            ? 'bg-red-100 text-red-700'
                            : po.status === 'SUBMITTED'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {po.status}
                      </span>
                    </div>
                  </div>

                  <div className="border-t mt-4 pt-4 flex flex-wrap gap-2">
                    {user.isCreator &&
                      po.creator_id === user.id &&
                      ['DRAFT', 'REJECTED'].includes(po.status) && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => openLineItems(po.id)}
                            className="bg-amber-700 text-white rounded-lg px-4 py-2 text-sm"
                          >
                            Manage Line Items
                          </button>

                          <label className="border border-amber-700 text-amber-800 rounded-lg px-4 py-2 text-sm cursor-pointer hover:bg-amber-50">
                            Upload PDF
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              disabled={busy}
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  uploadPdf(po.id, file);
                                  e.target.value = '';
                                }
                              }}
                            />
                          </label>

                          <button
                            disabled={busy}
                            onClick={() =>
                              performAction(po.id, 'SUBMIT')
                            }
                            className="bg-blue-700 text-white rounded-lg px-4 py-2 text-sm"
                          >
                            {po.status === 'REJECTED'
                              ? 'Resubmit'
                              : 'Submit for approval'}
                          </button>
                        </>
                      )}

                    {user.isApprover &&
                      po.creator_id !== user.id &&
                      po.status === 'SUBMITTED' && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() =>
                              performAction(po.id, 'APPROVE')
                            }
                            className="bg-green-700 text-white rounded-lg px-4 py-2 text-sm"
                          >
                            Approve
                          </button>

                          <button
                            disabled={busy}
                            onClick={() =>
                              performAction(po.id, 'REJECT')
                            }
                            className="bg-red-700 text-white rounded-lg px-4 py-2 text-sm"
                          >
                            Reject
                          </button>
                        </>
                      )}
                  </div>

                  {editingPO === po.id && (
                    <div className="border-t mt-5 pt-5">
                      <h4 className="font-bold text-lg mb-4">
                        Line Items — {po.po_number}
                      </h4>

                      <div className="space-y-4">
                        {lineItems.map((item, index) => (
                          <div
                            key={index}
                            className="grid md:grid-cols-4 gap-3 border rounded-lg p-4"
                          >
                            <input
                              className="border rounded-lg p-2"
                              placeholder="SKU (optional)"
                              value={item.sku}
                              onChange={(e) =>
                                updateLineItem(index, 'sku', e.target.value)
                              }
                            />

                            <input
                              className="border rounded-lg p-2"
                              placeholder="Product description"
                              value={item.description}
                              onChange={(e) =>
                                updateLineItem(
                                  index,
                                  'description',
                                  e.target.value
                                )
                              }
                              required
                            />

                            <input
                              className="border rounded-lg p-2"
                              type="number"
                              min="0.01"
                              step="0.01"
                              placeholder="Quantity"
                              value={item.quantity}
                              onChange={(e) =>
                                updateLineItem(
                                  index,
                                  'quantity',
                                  e.target.value
                                )
                              }
                              required
                            />

                            <div className="flex gap-2">
                              <input
                                className="border rounded-lg p-2 w-full"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Unit price (₹)"
                                value={item.unitPrice}
                                onChange={(e) =>
                                  updateLineItem(
                                    index,
                                    'unitPrice',
                                    e.target.value
                                  )
                                }
                                required
                              />

                              <button
                                type="button"
                                onClick={() => removeLineItem(index)}
                                disabled={lineItems.length === 1}
                                className="text-red-600 px-2 disabled:opacity-30"
                                title="Remove item"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={addLineItem}
                        className="mt-4 border border-amber-800 text-amber-800 rounded-lg px-4 py-2 text-sm"
                      >
                        + Add Another Item
                      </button>

                      <div className="mt-5 bg-stone-100 rounded-lg p-4">
                        <p className="text-sm text-gray-600">
                          PO Total: {money(po.po_total_paise)}
                        </p>

                        <p className="font-bold text-lg mt-1">
                          Line Items Total:{' '}
                          {money(Math.round(lineItemsTotal * 100))}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          The totals must match within ₹1 before saving.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 mt-4">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => saveLineItems(po.id)}
                          className="bg-green-700 text-white rounded-lg px-5 py-2 disabled:opacity-50"
                        >
                          {busy ? 'Saving...' : 'Save Line Items'}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setEditingPO(null)}
                          className="border rounded-lg px-5 py-2"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
