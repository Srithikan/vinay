import { useState } from 'react';
import {
  LayoutDashboard,
  MapPin,
  Package,
  Boxes,
  ClipboardList,
  Network,
  Menu,
  X,
  RotateCcw,
  Database,
  ShieldCheck,
} from 'lucide-react';
import { formatNumber } from '../utils/formatters';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'locations', label: 'Location Management', icon: MapPin },
  { id: 'products', label: 'Product Management', icon: Package },
  { id: 'supply', label: 'Supply Management', icon: Boxes },
  { id: 'demand', label: 'Demand Management', icon: ClipboardList },
  { id: 'intelligence', label: 'Intelligence & Matching', icon: Network },
];

const PAGE_TITLES = {
  dashboard: {
    title: 'Executive Dashboard',
    subtitle:
      'Real-time overview of supply, demand gaps, and optimal redistribution routes',
  },
  locations: {
    title: 'Location Management',
    subtitle:
      'Manage warehouses, suppliers, manufacturers, distribution centres, and markets',
  },
  products: {
    title: 'Product Management',
    subtitle: 'Maintain product catalog, categories, and measurement units',
  },
  supply: {
    title: 'Supply Management',
    subtitle:
      'Track available and reserved inventory across network locations',
  },
  demand: {
    title: 'Demand Management',
    subtitle:
      'Monitor location-level product requirements and priority urgency',
  },
  intelligence: {
    title: 'Intelligence & Matching Engine',
    subtitle:
      'Automated surplus-shortage pairing ranked by priority, distance, and cost',
  },
};

export default function Layout({
  activeTab,
  onSelectTab,
  kpis,
  onRequestReset,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const meta = PAGE_TITLES[activeTab] || PAGE_TITLES.dashboard;

  const handleNavClick = (id) => {
    onSelectTab(id);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col bg-[#0b192e] text-slate-100 shadow-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-950/50">
              <Network className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-wide text-white">
                Supply Chain
              </h1>
              <p className="text-xs font-medium text-blue-300">Intelligence</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Modules
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'intelligence' && kpis.totalRecommendedTransfers > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-blue-500/20 text-blue-300'
                    }`}
                  >
                    {kpis.totalRecommendedTransfers}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Info */}
        <div className="border-t border-slate-800 p-4 space-y-2.5">
          <div className="rounded-lg bg-slate-900/90 p-3 border border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Offline-Ready Storage</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              All records are stored locally in your browser via Local Storage.
            </p>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" />
              {kpis.totalLocations} Nodes · {kpis.totalProducts} SKUs
            </span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">
                {meta.title}
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2 text-xs">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 border border-emerald-200">
                Surplus: {formatNumber(kpis.totalSurplus)}
              </span>
              <span className="rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-700 border border-red-200">
                Shortage: {formatNumber(kpis.totalShortage)}
              </span>
              <button
                type="button"
                onClick={() => onSelectTab('intelligence')}
                className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
              >
                Routes: {kpis.totalRecommendedTransfers}
              </button>
            </div>

            <button
              type="button"
              onClick={onRequestReset}
              title="Reset to default sample dataset"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span>Reset Demo</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
