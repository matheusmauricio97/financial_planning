export type Household = { id: string; name: string; owner_id: string };
export type Person = { id: string; name: string; user_id: string | null; sort: number };
export type Category = { id: string; name: string; color: string; is_goals: boolean; sort: number };
export type Subcategory = { id: string; category_id: string; name: string; sort: number };
export type Goal = { id: string; name: string; target: number; initial_saved: number; due_month: string; color: string };
export type TxType = 'in' | 'out';
export type Tx = {
  id: string;
  type: TxType;
  amount: number;
  date: string;
  description: string;
  person_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  goal_id: string | null;
  group_id: string | null;
  installment_n: number | null;
  installment_of: number | null;
  repeat_kind: 'p' | 'm' | null;
};
export type Bill = {
  id: string;
  name: string;
  amount: number;
  due_day: number;
  person_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  goal_id: string | null;
  active: boolean;
  created_at: string;
};
export type Payment = { bill_id: string; month: string; amount: number };
export type SubStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'expired';
export type Subscription = {
  status: SubStatus;
  plan: string;
  trial_ends_at: string;
  current_period_end: string | null;
  provider: string | null;
};
export type Invite = { id: string; email: string; token: string; expires_at: string; accepted_at: string | null };

/* ---------- Tarefas ---------- */
export type Priority = 'alta' | 'media' | 'baixa' | 'nenhuma';
export type Task = {
  id: string;
  title: string;
  notes: string;
  due_date: string | null;
  due_time: string | null;
  priority: Priority;
  person_id: string | null;
  done_at: string | null;
};
export type RoutineItem = { id: string; title: string; note: string; time: string | null; weekdays: number[]; sort: number };
export type RoutineCheck = { item_id: string; date: string };
export type TaskList = { id: string; name: string; kind: 'compras' | 'checklist'; color: string; daily_reset: boolean; sort: number };
export type ListItem = { id: string; list_id: string; text: string; done_on: string | null; sort: number };
