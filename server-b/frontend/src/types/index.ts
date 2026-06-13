/** TypeScript 类型定义 */

export interface UserInfo {
  id: string;
  email: string;
  points: number;
  is_admin: boolean;
  is_verified: boolean;
  created_at: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserInfo;
}

export interface PointsInfo {
  points: number;
  us_stock_price: number;
  cn_stock_price: number;
  can_analyze_us: boolean;
  can_analyze_cn: boolean;
}

export interface RechargeResponse {
  success: boolean;
  message: string;
  points: number;
  card_type: string;
  card_value: number;
}

export interface AnalysisSubmitRequest {
  market: 'US' | 'CN';
  stock_name: string;
  stock_code: string;
}

export interface AnalysisSubmitResponse {
  task_id: string;
  status: string;
  market: string;
  stock_name: string;
  stock_code: string;
  points_used: number;
  points_remaining: number;
  message: string;
}

export interface TaskItem {
  id: string;
  market: string;
  stock_name: string;
  stock_code: string;
  points_used: number;
  status: string;
  retry_count: number;
  error_message: string | null;
  created_at: string | null;
  started_at: string | null;
  completed_at: string | null;
}

export interface TaskDetail extends TaskItem {
  hermes_instruction: string | null;
}

export interface TransactionItem {
  id: string;
  type: string;
  points: number;
  points_after: number;
  card_code: string | null;
  task_id: string | null;
  note: string | null;
  created_at: string | null;
}

export interface CardKeyItem {
  id: string;
  code: string;
  type: string;
  value: number;
  status: string;
  created_at: string | null;
  used_at: string | null;
  used_by: string | null;
}

export interface GenerateCardsRequest {
  type: 'us_stock' | 'cn_stock' | 'points';
  value: number;
  count: number;
  prefix: string;
}
