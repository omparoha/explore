export function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'N/A';
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `${currency} ${Math.round(num).toLocaleString()}`;
  }
}

export function formatDateRange(startDate, endDate) {
  if (!startDate) return 'Flexible dates';
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return String(startDate);
  const opts = { month: 'short', day: 'numeric', year: 'numeric' };
  if (!endDate) return start.toLocaleDateString('en-US', opts);
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return start.toLocaleDateString('en-US', opts);
  return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', opts)}`;
}

export function weatherCodeToLabel(code) {
  const map = {
    0: { label: 'Clear sky', icon: 'sun' },
    1: { label: 'Mainly clear', icon: 'sun' },
    2: { label: 'Partly cloudy', icon: 'cloud-sun' },
    3: { label: 'Overcast', icon: 'cloud' },
    45: { label: 'Foggy', icon: 'cloud-fog' },
    48: { label: 'Depositing rime fog', icon: 'cloud-fog' },
    51: { label: 'Light drizzle', icon: 'cloud-drizzle' },
    53: { label: 'Moderate drizzle', icon: 'cloud-drizzle' },
    55: { label: 'Dense drizzle', icon: 'cloud-drizzle' },
    61: { label: 'Slight rain', icon: 'cloud-rain' },
    63: { label: 'Moderate rain', icon: 'cloud-rain' },
    65: { label: 'Heavy rain', icon: 'cloud-rain' },
    71: { label: 'Slight snow', icon: 'snowflake' },
    73: { label: 'Moderate snow', icon: 'snowflake' },
    75: { label: 'Heavy snow', icon: 'snowflake' },
    80: { label: 'Rain showers', icon: 'cloud-rain' },
    81: { label: 'Moderate showers', icon: 'cloud-rain' },
    82: { label: 'Violent showers', icon: 'cloud-lightning' },
    95: { label: 'Thunderstorm', icon: 'cloud-lightning' },
  };
  return map[code] || { label: 'Variable conditions', icon: 'cloud-sun' };
}
