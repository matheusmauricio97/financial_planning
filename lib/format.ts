export const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
export const DIAS = ['dom','seg','ter','qua','qui','sex','sáb'];
export const PAL = ['#4f8bdc','#6aae5a','#6650d0','#dd7330','#4a9e98','#d9534f','#e59aab','#e0b13c','#8aab7b','#2f6f9f','#a0522d','#b0aca6'];
export const GCOL = ['#4f8bdc','#e0b13c','#6aae5a','#e59aab','#6650d0','#dd7330'];
export const GREY = '#b0aca6';

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const brl0 = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: Math.round(v * 100) % 100 ? 2 : 0 });

export const pad = (n: number) => String(n).padStart(2, '0');
/** Data local (não UTC) no formato AAAA-MM-DD. */
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => new Date();
export const todayIso = () => iso(new Date());
/** Primeiro dia do mês: AAAA-MM-01 */
export const monthStart = (y: number, m: number) => `${y}-${pad(m + 1)}-01`;
export const nextMonthStart = (y: number, m: number) => (m === 11 ? monthStart(y + 1, 0) : monthStart(y, m + 1));
export const pDate = (s: string) => {
  const [a, b, c] = s.split('-').map(Number);
  return new Date(a, b - 1, c || 1);
};
/** Soma k meses mantendo o dia (ou o último dia do mês, se não existir). */
export const addMonths = (ds: string, k: number) => {
  const [y, m, d] = ds.split('-').map(Number);
  const f = new Date(y, m - 1 + k, 1);
  const last = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
  return iso(new Date(f.getFullYear(), f.getMonth(), Math.min(d, last)));
};
export const monthLabel = (ds: string) => {
  const d = pDate(ds);
  return `${MESES[d.getMonth()].slice(0, 3)}/${d.getFullYear()}`;
};
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Converte "1.234,56" ou "1234.56" em número. */
export const parseMoney = (v: string) => {
  const s = String(v).trim().replace(/\s|R\$/g, '');
  if (!s) return 0;
  const n = s.includes(',') ? Number(s.replace(/\./g, '').replace(',', '.')) : Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};
export const moneyInput = (v: number | '' | null | undefined) => (v ? String(v).replace('.', ',') : '');

/** Soma dias a uma data AAAA-MM-DD (data local). */
export const addDays = (ds: string, n: number) => {
  const d = pDate(ds);
  return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
/** "09:30:00" → "09:30" */
export const hm = (t: string | null | undefined) => (t ? t.slice(0, 5) : '');
