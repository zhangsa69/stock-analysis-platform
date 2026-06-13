/**
 * API 服务层 - 封装所有后端请求
 */
const API_BASE = '/api/v1';

function getToken(): string | null {
  return localStorage.getItem('access_token');
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: '请求失败' }));
    throw new Error(body.detail || `HTTP ${res.status}`);
  }

  const contentType = res.headers.get('content-type');
  if (contentType?.includes('text/csv')) {
    return (await res.text()) as unknown as T;
  }

  return res.json();
}

// ========== 认证 ==========
export const authApi = {
  register: (email: string, password: string) =>
    request<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
};

// ========== 用户 ==========
export const userApi = {
  getMe: () => request<any>('/user/me'),
  getPoints: () => request<any>('/user/points'),
  getTransactions: (limit = 20, offset = 0) =>
    request<any>(`/user/transactions?limit=${limit}&offset=${offset}`),
};

// ========== 卡密 ==========
export const cardApi = {
  recharge: (code: string) =>
    request<any>('/card/recharge', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
};

// ========== 管理后台卡密 ==========
export const adminCardApi = {
  generate: (data: { type: string; value: number; count: number; prefix: string }) =>
    request<any>('/admin/cards/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  list: (status = 'all', limit = 50, offset = 0) =>
    request<any>(`/admin/cards?status=${status}&limit=${limit}&offset=${offset}`),

  export: (status = 'active') =>
    request<string>(`/admin/cards/export?status=${status}`),
};

// ========== 分析 ==========
export const analysisApi = {
  submit: (data: { market: string; stock_name: string; stock_code: string }) =>
    request<any>('/analysis/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  listTasks: (limit = 20, offset = 0) =>
    request<any>(`/analysis/tasks?limit=${limit}&offset=${offset}`),

  getTask: (taskId: string) =>
    request<any>(`/analysis/tasks/${taskId}`),
};
