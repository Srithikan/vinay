import {
  Package,
  MapPin,
  Boxes,
  ClipboardList,
  TrendingUp,
  AlertTriangle,
  Network,
  IndianRupee,
  ArrowRight,
  Flame,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import {
  formatCurrency,
  formatNumber,
  getPriorityBadgeClass,
} from '../utils/formatters';

export default function DashboardPage({ engineResult, demands, onNavigate }) {
  const {
    kpis,
    productSummary,
    locationSummary,
    recommendations,
  } = engineResult;

  const kpiCards = [
    {
      label: 'Total Products',
      value: formatNumber(kpis.totalProducts),
      subtext: 'Active catalog SKUs',
      icon: Package,
      iconBg: 'bg-slate-100 text-slate-700',
      valueColor: 'text-slate-900',
      targetTab: 'products',
    },
    {
      label: 'Total Locations',
      value: formatNumber(kpis.totalLocations),
      subtext: 'Warehouses, hubs & markets',
      icon: MapPin,
      iconBg: 'bg-slate-100 text-slate-700',
      valueColor: 'text-slate-900',
      targetTab: 'locations',
    },
    {
      label: 'Total Supply Quantity',
      value: formatNumber(kpis.totalSupplyQty),
      subtext: `Net of ${formatNumber(kpis.totalReservedQty)} reserved`,
      icon: Boxes,
      iconBg: 'bg-emerald-50 text-emerald-600',
      valueColor: 'text-slate-900',
      targetTab: 'supply',
    },
    {
      label: 'Total Demand Quantity',
      value: formatNumber(kpis.totalDemandQty),
      subtext: `${demands.length} active demand requests`,
      icon: ClipboardList,
      iconBg: 'bg-orange-50 text-orange-600',
      valueColor: 'text-slate-900',
      targetTab: 'demand',
    },
    {
      label: 'Total Surplus',
      value: formatNumber(kpis.totalSurplus),
      subtext: 'Available for redistribution',
      icon: TrendingUp,
      iconBg: 'bg-emerald-100 text-emerald-700',
      valueColor: 'text-emerald-600',
      targetTab: 'intelligence',
    },
    {
      label: 'Total Shortage',
      value: formatNumber(kpis.totalShortage),
      subtext: `${kpis.shortageFulfillmentRate}% covered by surplus`,
      icon: AlertTriangle,
      iconBg: 'bg-red-100 text-red-700',
      valueColor: 'text-red-600',
      targetTab: 'intelligence',
    },
    {
      label: 'Recommended Transfers',
      value: formatNumber(kpis.totalRecommendedTransfers),
      subtext: `${formatNumber(kpis.totalRecommendedQty)} units routed`,
      icon: Network,
      iconBg: 'bg-blue-100 text-blue-700',
      valueColor: 'text-blue-600',
      targetTab: 'intelligence',
    },
    {
      label: 'Est. Transportation Cost',
      value: formatCurrency(kpis.estimatedTotalTransportCost),
      subtext: 'Optimized by distance & load',
      icon: IndianRupee,
      iconBg: 'bg-blue-50 text-blue-700',
      valueColor: 'text-slate-900',
      targetTab: 'intelligence',
    },
  ];

  // Chart 1: Overall Supply vs Demand comparison
  const supplyVsDemandData = [
    { name: 'Net Supply', quantity: kpis.totalSupplyQty, fill: '#0f172a' },
    { name: 'Total Demand', quantity: kpis.totalDemandQty, fill: '#ea580c' },
    { name: 'Surplus', quantity: kpis.totalSurplus, fill: '#16a34a' },
    { name: 'Shortage', quantity: kpis.totalShortage, fill: '#dc2626' },
    {
      name: 'Matched Transfer',
      quantity: kpis.totalRecommendedQty,
      fill: '#2563eb',
    },
  ];

  // Chart 4: Redistribution Summary by Product
  const redistributionData = productSummary.filter(
    (p) => p.recommendedQty > 0 || p.shortage > 0 || p.surplus > 0
  );

  const criticalDemandsCount = demands.filter(
    (d) => d.priority === 'Critical'
  ).length;

  return (
    <div className="space-y-6">
      {/* Critical Demand Banner */}
      {criticalDemandsCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-orange-900">
            <Flame className="h-5 w-5 text-orange-600 shrink-0" />
            <span>
              <strong className="font-semibold">
                {criticalDemandsCount} Critical Demand
                {criticalDemandsCount > 1 ? 's' : ''}
              </strong>{' '}
              detected across the network. The matching engine prioritizes these
              destinations first.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('intelligence')}
            className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 transition-colors"
          >
            <span>View Recommendations</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.targetTab)}
              className="group rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-all hover:border-blue-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className={`mt-2 text-2xl font-bold ${card.valueColor}`}>
                    {card.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500 group-hover:text-slate-700">
                {card.subtext}
              </p>
            </button>
          );
        })}
      </div>

      {/* Charts Grid (2 x 2) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: Supply vs Demand Overview */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Supply vs Demand Overview
              </h3>
              <p className="text-xs text-slate-500">
                Aggregate network inventory, demand, gap &amp; matched volume
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={supplyVsDemandData}
                margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#475569' }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [formatNumber(value), 'Quantity']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="quantity" radius={[6, 6, 0, 0]} maxBarSize={54}>
                  {supplyVsDemandData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Product-wise Supply and Demand */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Product-wise Supply &amp; Demand
            </h3>
            <p className="text-xs text-slate-500">
              Net available stock vs total demand per SKU
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={productSummary}
                margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value, name) => [formatNumber(value), name]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="supply"
                  name="Net Supply"
                  fill="#0f172a"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="demand"
                  name="Total Demand"
                  fill="#ea580c"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Location-wise Surplus and Shortage */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Location-wise Surplus &amp; Shortage
            </h3>
            <p className="text-xs text-slate-500">
              Excess inventory (green) vs local deficits (red) by hub
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={locationSummary}
                margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value, name) => [formatNumber(value), name]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="surplus"
                  name="Surplus"
                  fill="#16a34a"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="shortage"
                  name="Shortage"
                  fill="#dc2626"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Redistribution Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Redistribution Summary
              </h3>
              <p className="text-xs text-slate-500">
                Shortage quantity vs recommended transfer volume per product
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200">
              {kpis.shortageFulfillmentRate}% Fulfilled
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={redistributionData}
                margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value, name) => [formatNumber(value), name]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="shortage"
                  name="Shortage"
                  fill="#dc2626"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="recommendedQty"
                  name="Recommended Transfer"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Recommended Transfers Preview */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Top Recommended Redistribution Routes
            </h3>
            <p className="text-xs text-slate-500">
              Highest priority and shortest-distance transfers ready for
              execution
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('intelligence')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            <span>Open Matching Engine</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">From (Surplus)</th>
                <th className="px-4 py-2.5">To (Shortage)</th>
                <th className="px-4 py-2.5">Priority</th>
                <th className="px-4 py-2.5 text-right">Transfer Qty</th>
                <th className="px-4 py-2.5 text-right">Distance</th>
                <th className="px-4 py-2.5 text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recommendations.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No transfers currently needed — supply and demand are
                    balanced.
                  </td>
                </tr>
              ) : (
                recommendations.slice(0, 5).map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {rec.product.name}
                    </td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">
                      {rec.sourceLocation.name}
                    </td>
                    <td className="px-4 py-3 text-red-700 font-medium">
                      {rec.destinationLocation.name}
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
                    <td className="px-4 py-3 text-right font-bold text-blue-700">
                      {formatNumber(rec.transferQty)} {rec.unit}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {formatNumber(rec.distanceKm)} km
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(rec.estimatedCost)}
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
