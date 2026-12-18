'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFin } from '@/components/finance/FinanceProvider';
import { DEFAULT_LAYOUT, normalizeLayout, type LayoutItem } from './widgets';

const KEY = 'home-layout';

/** Layout da tela Hoje: aparece na hora (cópia local) e é salvo na conta (vale em todos os aparelhos). */
export function useHomeLayout() {
  const { sb, me } = useFin();
  const [layout, setLayout] = useState<LayoutItem[]>(() => {
    try { return normalizeLayout(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return DEFAULT_LAYOUT; }
  });
  const [cloud, setCloud] = useState(true); // false = coluna ainda não existe no banco (falta a migração 0005)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!me.id) return;
    sb.from('profiles').select('home_layout').eq('id', me.id).maybeSingle().then(({ data, error }) => {
      if (error) return setCloud(false);
      if (data?.home_layout) {
        const l = normalizeLayout(data.home_layout);
        setLayout(l);
        try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {}
      }
    });
  }, [sb, me.id]);

  const save = useCallback((l: LayoutItem[]) => {
    setLayout(l);
    try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {}
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (me.id) sb.from('profiles').update({ home_layout: l }).eq('id', me.id).then(({ error }) => error && setCloud(false));
    }, 600);
  }, [sb, me.id]);

  return { layout, save, cloud };
}
