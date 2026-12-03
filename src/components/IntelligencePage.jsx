import { useMemo, useState } from 'react';
import {
  Network,
  ArrowRight,
  Truck,
  AlertCircle,
  CheckCircle2,
  Download,
  SlidersHorizontal,
  Search,
  Send,
} from 'lucide-react';
import {
  formatCurrency,
  formatNumber,
  getPriorityBadgeClass,
  getStatusBadgeClass,
} from '../utils/formatters';

export default function IntelligencePage({
  engineResult,
  transportSettings,
  onUpdateTransportSettings,
  onExecuteTransfer,
}) {
  const { kpis, recommendations, locationProductGaps, unmetShortages } =
    engineResult;

  const [gapFilter, setGapFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [dispatchedBanner, setDispatchedBanner] = useState('');

  const filteredRecommendations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recommendations;
    return recommendations.filter(
      (rec) =>
        rec.product.name.toLowerCase().includes(q) ||
        rec.sourceLocation.name.toLowerCase().includes(q) ||
        rec.destinationLocation.name.toLowerCase().includes(q) ||
        rec.priority.toLowerCase().includes(q)
    );
  }, [recommendations, searchQuery]);

  const filteredGaps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locationProductGaps
      .filter((gap) => gapFilter === 'All' || gap.status === gapFilter)
      .filter((gap) => {
        if (!q) return true;
        return (
          gap.location.name.toLowerCase().includes(q) ||
          gap.product.name.toLowerCase().includes(q) ||
          gap.status.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.shortage - a.shortage || b.surplus - a.surplus);
  }, [locationProductGaps, gapFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = [
      'Product',
      'Product Code',
      'Unit',
      'Source Location',
      'Destination Location',
      'Priority',
      'Recommended Qty',
      'Distance (km)',
      'Estimated Cost (INR)',
      'Suitability Score',
    ];
    const rows = recommendations.map((r) => [
      `"${r.product.name}"`,
      r.product.code,
      r.unit,
      `"${r.sourceLocation.name}"`,
      `"${r.destinationLocation.name}"`,
      r.priority,
      r.transferQty,
      r.distanceKm,
      r.estimatedCost,
      `${r.suitabilityScore}%`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'supply-chain-redistribution-plan.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDispatch = (rec) => {
    onExecuteTransfer(rec);
    setDispatchedBanner(
      `Dispatched ${formatNumber(rec.transferQty)} ${rec.unit} of ${
        rec.product.name
      } from ${rec.sourceLocation.name} to ${rec.destinationLocation.name}.`
    );
    setTimeout(() => setDispatchedBanner(''), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Banner notification after executing a recommended transfer */}
      {dispatchedBanner && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{dispatchedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setDispatchedBanner('')}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Intelligence KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recommended Transfers
          </p>
          <p className="mt-1.5 text-2xl font-bold text-blue-600">
            {kpis.totalRecommendedTransfers}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatNumber(kpis.totalRecommendedQty)} total units matched
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Shortage Coverage
          </p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-600">
            {kpis.shortageFulfillmentRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatNumber(kpis.totalRecommendedQty)} of{' '}
            {formatNumber(kpis.totalShortage)} deficit covered
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Est. Redistribution Cost
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatCurrency(kpis.estimatedTotalTransportCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Based on Haversine distance &amp; freight rates
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Unmet Network Shortages
          </p>
          <p
            className={`mt-1.5 text-2xl font-bold ${
              unmetShortages.length > 0 ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {unmetShortages.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {unmetShortages.length > 0
              ? 'Locations needing external procurement'
              : 'All shortages covered by surplus'}
          </p>
        </div>
      </div>

      {/* Cost Parameters & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <SlidersHorizontal className="h-4 w-4 text-blue-600" />
              <span>Cost Parameters:</span>
            </div>

            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Base (₹)</span>
              <input
                type="number"
                min="0"
                value={transportSettings.baseDispatchCost}
                onChange={(e) =>
                  onUpdateTransportSettings({
                    ...transportSettings,
                    baseDispatchCost: Number(e.target.value) || 0,
                  })
                }
                className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Rate/km (₹)</span>
              <input
                type="number"
                min="0"
                value={transportSettings.ratePerKm}
                onChange={(e) =>
                  onUpdateTransportSettings({
                    ...transportSettings,
                    ratePerKm: Number(e.target.value) || 0,
                  })
                }
                className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Handling/unit (₹)</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={transportSettings.handlingCostPerUnit}
                onChange={(e) =>
                  onUpdateTransportSettings({
                    ...transportSettings,
                    handlingCostPerUnit: Number(e.target.value) || 0,
                  })
                }
                className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by product or location..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={recommendations.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Plan CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recommended Redistribution Transfers */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#0b192e] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <Network className="h-5 w-5 text-blue-400" />
            <div>
              <h3 className="text-sm font-semibold">
                Recommended Redistribution Plan ({filteredRecommendations.length})
              </h3>
              <p className="text-[11px] text-slate-300">
                Prioritizes Critical &amp; High demand nodes, matched to nearest
                low-cost surplus sources
              </p>
            </div>
          </div>
          <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-200 border border-blue-400/30">
            Transfer Qty = min(Source Surplus, Dest Shortage)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Redistribution Route</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3 text-right">Transfer Qty</th>
                <th className="px-4 py-3 text-right">Distance</th>
                <th className="px-4 py-3 text-right">Est. Cost</th>
                <th className="px-4 py-3">Match Score</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecommendations.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No redistribution transfers required or matched right now.
                  </td>
                </tr>
              ) : (
                filteredRecommendations.map((rec) => (
                  <tr key={rec.id} className="hover:bg-blue-50/30">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {rec.product.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {rec.product.code}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
                          {rec.sourceLocation.name}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                        <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800 border border-red-200">
                          {rec.destinationLocation.name}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {rec.sourceLocation.state} →{' '}
                        {rec.destinationLocation.state}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                          rec.priority
                        )}`}
                      >
                        {rec.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-bold text-blue-700">
                        {formatNumber(rec.transferQty)} {rec.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Truck className="h-3.5 w-3.5 text-slate-400" />
                        {formatNumber(rec.distanceKm)} km
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-semibold text-slate-900">
                        {formatCurrency(rec.estimatedCost)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatCurrency(rec.costPerUnit)}/{rec.unit}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${rec.suitabilityScore}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">
                          {rec.suitabilityScore}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDispatch(rec)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                        title="Apply this transfer to inventory & demand records"
                      >
                        <Send className="h-3 w-3" />
                        <span>Dispatch</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unmet Shortages Alert (if global demand > global supply) */}
      {unmetShortages.length > 0 && (
        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-orange-900">
            <AlertCircle className="h-5 w-5 text-orange-600" />
            <span>
              Unfulfilled Network Shortages ({unmetShortages.length}) — External
              Procurement Recommended
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {unmetShortages.map((item) => (
              <div
                key={item.key}
                className="rounded-lg border border-orange-200 bg-white p-3 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{item.product.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${getPriorityBadgeClass(
                      item.priority || 'Medium'
                    )}`}
                  >
                    {item.priority || 'Medium'}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{item.location.name}</p>
                <p className="mt-1 font-bold text-red-600">
                  Remaining Deficit: {formatNumber(item.unmetQty)}{' '}
                  {item.product.unit}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Location-Product Gap Analysis Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Location-Wise Supply vs Demand Gap Matrix ({filteredGaps.length})
            </h3>
            <p className="text-xs text-slate-500">
              Surplus = max(Net Available − Local Demand, 0) · Shortage =
              max(Local Demand − Net Available, 0)
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {['All', 'Surplus', 'Shortage', 'Balanced'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setGapFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  gapFilter === tab
                    ? 'bg-[#0b192e] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Net Supply</th>
                <th className="px-4 py-3 text-right">Local Demand</th>
                <th className="px-4 py-3 text-right">Surplus</th>
                <th className="px-4 py-3 text-right">Shortage</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredGaps.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No gap records match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredGaps.map((gap) => (
                  <tr key={gap.key} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {gap.location.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {gap.location.type} · {gap.location.state}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {gap.product.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {gap.product.code}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">
                      {formatNumber(gap.netAvailable)} {gap.product.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">
                      {formatNumber(gap.localDemand)} {gap.product.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                      {gap.surplus > 0
                        ? `+${formatNumber(gap.surplus)} ${gap.product.unit}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-red-600">
                      {gap.shortage > 0
                        ? `-${formatNumber(gap.shortage)} ${gap.product.unit}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                          gap.status
                        )}`}
                      >
                        {gap.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
