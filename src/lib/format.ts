export type AppLanguage = 'en' | 'bn';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function localizeDigits(input: string | number, lang: AppLanguage = 'en'): string {
  const str = String(input);
  if (lang !== 'bn') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatNumber(amount: number, lang: AppLanguage = 'en'): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  return new Intl.NumberFormat(locale).format(amount);
}

export function formatCurrency(amount: number, lang: AppLanguage = 'en'): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  return amount < 0 ? `-৳${formatted}` : `৳${formatted}`;
}

export function formatCurrencyCompact(amount: number, lang: AppLanguage = 'en'): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
  return amount < 0 ? `-৳${formatted}` : `৳${formatted}`;
}

export function formatDate(dateStr: string, lang: AppLanguage = 'en'): string {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(Prof\.\s*)?(Dr\.\s*|ডা\.\s*|অধ্যাপক\s+)/i, '')
    .trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export type CredentialHealth = {
  state: 'Valid' | 'Expiring Soon' | 'Expired';
  daysRemaining: number;
};

export function getCredentialHealth(expiryDate: string, referenceDate = '2026-12-04'): CredentialHealth {
  const exp = new Date(`${expiryDate}T00:00:00Z`).getTime();
  const ref = new Date(`${referenceDate}T00:00:00Z`).getTime();
  const daysRemaining = Math.round((exp - ref) / 86400000);
  if (daysRemaining < 0) return { state: 'Expired', daysRemaining };
  if (daysRemaining <= 45) return { state: 'Expiring Soon', daysRemaining };
  return { state: 'Valid', daysRemaining };
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
