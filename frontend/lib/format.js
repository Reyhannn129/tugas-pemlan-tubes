export function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(new Date(value));
}

export function formatDateTime(value) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function getCountdown(value) {
  const distance = new Date(value).getTime() - Date.now();
  if (distance <= 0) return "Ditutup";
  const days = Math.floor(distance / 86400000);
  const hours = Math.floor((distance % 86400000) / 3600000);
  if (days > 0) return `${days} hari ${hours} jam lagi`;
  return `${hours} jam lagi`;
}

export function getQuotaPercent(used, quota) {
  return Math.min(100, Math.round((used / Math.max(quota, 1)) * 100));
}
