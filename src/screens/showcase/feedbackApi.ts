const API = 'https://arduino-course-feedback.zxy15848244482.chatgpt.site/api';
const VISITOR_KEY = 'arduino-course-feedback-visitor';
let visitor: string | undefined;

export const CATEGORIES = {
  idea: '创意构思',
  technical: '技术实现',
  interaction: '交互体验',
} as const;
export type Category = keyof typeof CATEGORIES;
export type Summary = { likes: number; comments: number; liked: boolean };
export type Comment = {
  id: number;
  category: Category;
  name: string;
  body: string;
  createdAt: number;
  mine: boolean;
  parentId: number | null;
  parentName: string | null;
};

function visitorId() {
  if (visitor) return visitor;
  try {
    const saved = localStorage.getItem(VISITOR_KEY);
    if (saved && /^[0-9a-f]{64}$/.test(saved)) return (visitor = saved);
  } catch { /* Storage can be disabled in an embedded browser. */ }
  visitor = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem(VISITOR_KEY, visitor); } catch { /* Keep the identity for this visit. */ }
  return visitor;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Course-Visitor', visitorId());
  if (init.body) headers.set('Content-Type', 'application/json');
  const signal = init.signal ?? AbortSignal.timeout?.(12000);
  let response: Response;
  try { response = await fetch(API + path, { ...init, headers, signal }); }
  catch { throw new Error('互动服务连接失败，请重试。'); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? '互动服务暂时不可用，请稍后重试。');
  return data as T;
}

export const feedback = {
  counts: () => request<Record<string, Summary>>('/counts'),
  like: (work: string, liked: boolean) => request<{ summary: Summary }>(`/works/${work}/like`, {
    method: 'POST', body: JSON.stringify({ liked }),
  }),
  comments: (work: string, before: number | null = null, signal?: AbortSignal) =>
    request<{ entries: Comment[]; before: number | null }>(`/works/${work}/comments${before === null ? '' : `?before=${before}`}`, { signal }),
  post: (work: string, input: { category: Category; name: string; body: string; parentId: number | null; requestId: string }) =>
    request<{ id: number; summary: Summary }>(`/works/${work}/comments`, { method: 'POST', body: JSON.stringify(input) }),
  remove: (work: string, id: number) =>
    request<{ summary: Summary }>(`/works/${work}/comments/${id}`, { method: 'DELETE' }),
};
