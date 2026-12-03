import { useMemo, useState } from 'react';
import {
  Boxes,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import { generateId } from '../utils/storage';
import { formatNumber } from '../utils/formatters';

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function SupplyPage({
  supplies,
  locations,
  products,
  onSaveSupplies,
}) {
  const [form, setForm] = useState({
    locationId: locations[0]?.id || '',
    productId: products[0]?.id || '',
    availableQty: '',
    reservedQty: '0',
    date: getTodayDate(),
    expiryDate: '',
    notes: '',
  });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );
  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const filteredSupplies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return supplies.filter((sup) => {
      if (!q) return true;
      const loc = locationMap.get(sup.locationId);
      const prod = productMap.get(sup.productId);
      return (
        (loc?.name || '').toLowerCase().includes(q) ||
        (loc?.code || '').toLowerCase().includes(q) ||
        (prod?.name || '').toLowerCase().includes(q) ||
        (prod?.code || '').toLowerCase().includes(q) ||
        (sup.notes || '').toLowerCase().includes(q)
      );
    });
  }, [supplies, searchQuery, locationMap, productMap]);

  const previewNet = useMemo(() => {
    const avail = Number(form.availableQty) || 0;
    const res = Number(form.reservedQty) || 0;
    return avail - res;
  }, [form.availableQty, form.reservedQty]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      locationId: locations[0]?.id || '',
      productId: products[0]?.id || '',
      availableQty: '',
      reservedQty: '0',
      date: getTodayDate(),
      expiryDate: '',
      notes: '',
    });
    setError('');
    setShowForm(true);
  };

  const handleEdit = (sup) => {
    setEditingId(sup.id);
    setForm({
      locationId: sup.locationId,
      productId: sup.productId,
      availableQty: String(sup.availableQty),
      reservedQty: String(sup.reservedQty),
      date: sup.date || getTodayDate(),
      expiryDate: sup.expiryDate || '',
      notes: sup.notes || '',
    });
    setError('');
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.locationId || !form.productId) {
      setError('Please select both a Location and a Product.');
      return;
    }

    const availableQty = Number(form.availableQty);
    const reservedQty = Number(form.reservedQty || 0);

    if (!Number.isFinite(availableQty) || availableQty < 0) {
      setError('Available Quantity must be zero or a positive number.');
      return;
    }
    if (!Number.isFinite(reservedQty) || reservedQty < 0) {
      setError('Reserved Quantity must be zero or a positive number.');
      return;
    }
    if (reservedQty > availableQty) {
      setError('Reserved Quantity cannot exceed Available Quantity.');
      return;
    }

    const payload = {
      id: editingId || generateId('sup'),
      locationId: form.locationId,
      productId: form.productId,
      availableQty,
      reservedQty,
      date: form.date || getTodayDate(),
      expiryDate: form.expiryDate || '',
      notes: form.notes.trim(),
    };

    if (editingId) {
      onSaveSupplies(
        supplies.map((item) => (item.id === editingId ? payload : item))
      );
    } else {
      onSaveSupplies([payload, ...supplies]);
    }

    handleCancel();
  };

  const handleDelete = (id) => {
    onSaveSupplies(supplies.filter((item) => item.id !== id));
    if (editingId === id) {
      handleCancel();
    }
  };

  const selectedProduct = productMap.get(form.productId);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by location, product, or notes..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          disabled={locations.length === 0 || products.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b192e] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Supply Record</span>
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Boxes className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Supply Record' : 'Record Available Supply'}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Location *
              </label>
              <select
                value={form.locationId}
                onChange={(e) =>
                  setForm({ ...form, locationId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                required
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Product *
              </label>
              <select
                value={form.productId}
                onChange={(e) =>
                  setForm({ ...form, productId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                required
              >
                {products.map((prod) => (
                  <option key={prod.id} value={prod.id}>
                    {prod.name} ({prod.unit})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Available Quantity{' '}
                {selectedProduct ? `(${selectedProduct.unit})` : ''} *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.availableQty}
                onChange={(e) =>
                  setForm({ ...form, availableQty: e.target.value })
                }
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Reserved Quantity{' '}
                {selectedProduct ? `(${selectedProduct.unit})` : ''}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.reservedQty}
                onChange={(e) =>
                  setForm({ ...form, reservedQty: e.target.value })
                }
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Record Date *
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Expiry Date (Optional)
              </label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) =>
                  setForm({ ...form, expiryDate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Net Available Stock (Auto-Calculated)
              </label>
              <div
                className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                  previewNet < 0
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {formatNumber(previewNet)} {selectedProduct?.unit || ''}
                <span className="ml-2 text-xs font-normal opacity-80">
                  (= Available − Reserved)
                </span>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Notes
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Batch number, warehouse bay, QC notes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Check className="h-4 w-4" />
              <span>{editingId ? 'Update Supply' : 'Save Supply'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Supply Records Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-800">
            Supply Inventory Records ({filteredSupplies.length})
          </h3>
          <span className="text-xs text-slate-500">
            Net Available Stock = Available − Reserved
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Available</th>
                <th className="px-4 py-3 text-right">Reserved</th>
                <th className="px-4 py-3 text-right">Net Available</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSupplies.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No supply records found.
                  </td>
                </tr>
              ) : (
                filteredSupplies.map((sup) => {
                  const loc = locationMap.get(sup.locationId);
                  const prod = productMap.get(sup.productId);
                  const netStock =
                    (Number(sup.availableQty) || 0) -
                    (Number(sup.reservedQty) || 0);

                  return (
                    <tr key={sup.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {loc?.name || 'Unknown Location'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {loc?.code} · {loc?.type}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {prod?.name || 'Unknown Product'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {prod?.code}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700">
                        {formatNumber(sup.availableQty)} {prod?.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {formatNumber(sup.reservedQty)} {prod?.unit}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                          {formatNumber(netStock)} {prod?.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {sup.date}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {sup.expiryDate || '—'}
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-xs text-slate-600">
                        {sup.notes || '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEdit(sup)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            title="Edit supply record"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(sup.id)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete supply record"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
