'use client';
import { useEffect, useState } from 'react';
import { brl0, cap, DIAS, MESES, pDate } from '@/lib/format';
import type { Bill, Tx } from '@/lib/types';
import { useFin } from './FinanceProvider';

export function Sheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => {
      document.documentElement.style.overflow = prev;
      document.removeEventListener('keydown', k);
    };
  }, [onClose]);
  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}

/** Botão de excluir que pede um segundo toque para confirmar. */
export function ConfirmButton({ label, confirmLabel = 'Toque de novo para confirmar', onConfirm, className = 'ghost del' }: { label: string; confirmLabel?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" className={className} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? confirmLabel : label}
    </button>
  );
}

export function Ring({ p, color, size = 64 }: { p: number; color: string; size?: number }) {
  const r = size / 2 - 6, L = 2 * Math.PI * r, v = Math.max(0, Math.min(p, 1));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity=".22" strokeWidth="6" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${L * v} ${L}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fontSize={size / 4.2} fontWeight="700" fill="currentColor">{Math.round(p * 100)}%</text>
    </svg>
  );
}

export function MonthNav() {
  const { month, shiftMonth } = useFin();
  return (
    <div className="month w">
      <button className="rb" onClick={() => shiftMonth(-1)} aria-label="Mês anterior">‹</button>
      <h2>{cap(MESES[month.m])} {month.y}</h2>
      <button className="rb" onClick={() => shiftMonth(1)} aria-label="Próximo mês">›</button>
    </div>
  );
}

export function CatLabel({ cat, sub, goal }: { cat: string | null; sub: string | null; goal?: string | null }) {
  const { catOf, subOf, goals } = useFin();
  const g = goal ? goals.find((x) => x.id === goal)?.name : undefined;
  const s = g ?? subOf(sub)?.name;
  return <>{catOf(cat).name}{s ? ` › ${s}` : ''}</>;
}

export function TxRow({ t, onClick }: { t: Tx; onClick: () => void }) {
  const { catOf, subOf, personOf, goals } = useFin();
  const d = pDate(t.date);
  const title = t.description || goals.find((g) => g.id === t.goal_id)?.name || subOf(t.subcategory_id)?.name || catOf(t.category_id).name;
  return (
    <button className="li" onClick={onClick}>
      <span className="dot" style={{ background: catOf(t.category_id).color }} />
      <span className="t">
        <div>{title}{t.installment_of ? <> <span className="tag">{t.repeat_kind === 'm' ? 'mês ' : ''}{t.installment_n}/{t.installment_of}</span></> : null}</div>
        <div>{personOf(t.person_id) && <span className="tag">{personOf(t.person_id)!.name}</span>}<span>{DIAS[d.getDay()]}., {d.getDate()} · <CatLabel cat={t.category_id} sub={t.subcategory_id} goal={t.goal_id} /></span></div>
      </span>
      <span className="v" style={t.type === 'in' ? { color: 'var(--green)' } : undefined}>{t.type === 'in' ? '+' : '−'} {brl0(t.amount)}</span>
    </button>
  );
}

export type BillView = Bill & { isPaid: boolean; paidAmount: number; month: string };

export function BillRow({ b, onToggle, onEdit }: { b: BillView; onToggle: () => void; onEdit: () => void }) {
  const { catOf, personOf, month } = useFin();
  const now = new Date();
  const lastDay = new Date(month.y, month.m + 1, 0).getDate();
  const due = new Date(month.y, month.m, Math.min(b.due_day, lastDay));
  const diff = Math.round((due.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 864e5);
  const st = b.isPaid ? 'paga' : diff < 0 ? <span style={{ color: 'var(--red)' }}>atrasada {-diff}d</span> : diff === 0 ? 'vence hoje' : diff === 1 ? 'vence amanhã' : `vence dia ${due.getDate()}`;
  return (
    <div className={`li ${b.isPaid ? 'done' : ''}`}>
      <button className={`chk ${b.isPaid ? 'on' : ''}`} onClick={onToggle} aria-label={`Marcar ${b.name} como ${b.isPaid ? 'não paga' : 'paga'}`}>{b.isPaid ? '✓' : ''}</button>
      <button className="t" onClick={onEdit}>
        <div>{b.name}</div>
        <div><span className="dot" style={{ background: catOf(b.category_id).color }} /><span><CatLabel cat={b.category_id} sub={b.subcategory_id} goal={b.goal_id} /> · {st}{personOf(b.person_id) ? ` · ${personOf(b.person_id)!.name}` : ''}</span></div>
      </button>
      <span className="v">{brl0(b.isPaid ? b.paidAmount : b.amount)}</span>
    </div>
  );
}

export function Loading() {
  return <div className="loading w">Carregando…</div>;
}
