import { useMemo, useState } from 'react';
import {
  ClipboardList,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import { DEMAND_PRIORITIES } from '../data/seedData';
import { generateId } from '../utils/storage';
import { formatNumber, getPriorityBadgeClass } from '../utils/formatters';

function getFutureDate(days = 5) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function DemandPage({
  demands,
  locations,
  products,
  onSaveDemands,
}) {
  const [form, setForm] = useState({
    locationId: locations[0]?.id || '',
    productId: products[0]?.id || '',
    requiredQty: '',
    priority: 'Medium',
    requiredDate: getFutureDate(5),
    notes: '',
  });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [error, setError] = useState('');

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );
  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const filteredDemands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return demands.filter((dem) => {
      const matchesPriority =
        priorityFilter === 'All' || dem.priority === priorityFilter;
      if (!matchesPriority) return false;
      if (!q) return true;
      const loc = locationMap.get(dem.locationId);
      const prod = productMap.get(dem.productId);
      return (
        (loc?.name || '').toLowerCase().includes(q) ||
        (loc?.code || '').toLowerCase().includes(q) ||
        (prod?.name || '').toLowerCase().includes(q) ||
        (prod?.code || '').toLowerCase().includes(q) ||
        (dem.notes || '').toLowerCase().includes(q)
      );
    });
  }, [demands, searchQuery, priorityFilter, locationMap, productMap]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      locationId: locations[0]?.id || '',
      productId: products[0]?.id || '',
      requiredQty: '',
      priority: 'Medium',
      requiredDate: getFutureDate(5),
      notes: '',
    });
    setError('');
    setShowForm(true);
  };

  const handleEdit = (dem) => {
    setEditingId(dem.id);
    setForm({
      locationId: dem.locationId,
      productId: dem.productId,
      requiredQty: String(dem.requiredQty),
      priority: dem.priority,
      requiredDate: dem.requiredDate || getFutureDate(5),
      notes: dem.notes || '',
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

    const requiredQty = Number(form.requiredQty);
    if (!Number.isFinite(requiredQty) || requiredQty <= 0) {
      setError('Required Quantity must be greater than zero.');
      return;
    }

    const payload = {
      id: editingId || generateId('dem'),
      locationId: form.locationId,
      productId: form.productId,
      requiredQty,
      priority: form.priority,
      requiredDate: form.requiredDate || getFutureDate(5),
      notes: form.notes.trim(),
    };

    if (editingId) {
      onSaveDemands(
        demands.map((item) => (item.id === editingId ? payload : item))
      );
    } else {
      onSaveDemands([payload, ...demands]);
    }

    handleCancel();
  };

  const handleDelete = (id) => {
    onSaveDemands(demands.filter((item) => item.id !== id));
    if (editingId === id) {
      handleCancel();
    }
  };

  const selectedProduct = productMap.get(form.productId);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by location, product, or notes..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Priorities</option>
            {DEMAND_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          disabled={locations.length === 0 || products.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b192e] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Demand Record</span>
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
              <ClipboardList className="h-5 w-5 text-orange-600" />
              <h3 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Demand Record' : 'Record Location Demand'}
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
                Required Quantity{' '}
                {selectedProduct ? `(${selectedProduct.unit})` : ''} *
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={form.requiredQty}
                onChange={(e) =>
                  setForm({ ...form, requiredQty: e.target.value })
                }
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Priority *
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {DEMAND_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Required Date *
              </label>
              <input
                type="date"
                value={form.requiredDate}
                onChange={(e) =>
                  setForm({ ...form, requiredDate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-5">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Notes
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Order reference, urgency justification, delivery window..."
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
              <span>{editingId ? 'Update Demand' : 'Save Demand'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Demand Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-800">
            Demand Requisitions ({filteredDemands.length})
          </h3>
          <span className="text-xs text-slate-500">
            Critical &amp; High priorities are fulfilled first by the Matching Engine
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Required Qty</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Required Date</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDemands.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No demand records found.
                  </td>
                </tr>
              ) : (
                filteredDemands.map((dem) => {
                  const loc = locationMap.get(dem.locationId);
                  const prod = productMap.get(dem.productId);

                  return (
                    <tr key={dem.id} className="hover:bg-slate-50/80">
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
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">
                        {formatNumber(dem.requiredQty)} {prod?.unit}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                            dem.priority
                          )}`}
                        >
                          {dem.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {dem.requiredDate}
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-xs text-slate-600">
                        {dem.notes || '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEdit(dem)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            title="Edit demand record"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(dem.id)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete demand record"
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
