export function formatINR(value, options = {}) {
  const { decimals = 2 } = options;
  const num = Number(value) || 0;
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatINRWhole(value) {
  const num = Math.round(Number(value) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}
