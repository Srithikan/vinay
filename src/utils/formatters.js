export function formatNumber(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN').format(num);
}

export function formatCurrency(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function getPriorityBadgeClass(priority) {
  switch (priority) {
    case 'Critical':
      return 'bg-orange-100 text-orange-800 border border-orange-300';
    case 'High':
      return 'bg-red-100 text-red-700 border border-red-200';
    case 'Medium':
      return 'bg-amber-100 text-amber-800 border border-amber-200';
    case 'Low':
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Surplus':
      return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    case 'Shortage':
      return 'bg-red-100 text-red-700 border border-red-200';
    case 'Balanced':
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}
