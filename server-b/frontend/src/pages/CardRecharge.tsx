import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { CreditCard, CheckCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { cardApi, userApi } from '../services/api';
import { toast } from '../components/ui/Toast';
import type { RechargeResponse } from '../types';

export default function CardRecharge() {
  const { isAuthenticated, updatePoints } = useAuthStore();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RechargeResponse | null>(null);

  if (!isAuthenticated) return <Navigate to="/login" />;

  const typeLabels: Record<string, string> = {
    us_stock: '美股卡',
    cn_stock: 'A股卡',
    points: '点数卡',
  };

  const handleRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      toast.error('请输入卡密');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await cardApi.recharge(trimmed);
      setResult(res);
      updatePoints(res.points);
      toast.success(res.message);
      setCode('');
    } catch (err: any) {
      toast.error(err.message || '充值失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">卡密充值</h1>

      <div className="grid md:grid-cols-2 gap-8">
        {/* 充值表单 */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <CreditCard className="w-8 h-8 text-primary-600" />
            <div>
              <h2 className="text-lg font-semibold">输入卡密</h2>
              <p className="text-sm text-gray-500">在发卡平台购买卡密后在此充值</p>
            </div>
          </div>

          <form onSubmit={handleRecharge} className="space-y-4">
            <div>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="input-field text-lg tracking-wider font-mono"
                placeholder="输入卡密，如 STOCK-US-XXXXXXXX"
                maxLength={32}
              />
            </div>
            <button type="submit" disabled={loading || !code.trim()} className="btn-primary w-full">
              {loading ? '验证中...' : '充值'}
            </button>
          </form>

          {result && (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="font-semibold text-green-800">{result.message}</span>
              </div>
              <div className="text-sm text-green-700 space-y-1">
                <div>类型: {typeLabels[result.card_type] || result.card_type}</div>
                <div>面值: {result.card_value} 点</div>
                <div>余额: {result.points} 点</div>
              </div>
            </div>
          )}
        </div>

        {/* 说明 */}
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold">使用说明</h2>
          <div className="space-y-3 text-sm text-gray-600">
            <div className="flex items-start gap-2">
              <span className="text-primary-600 font-bold min-w-[20px]">1.</span>
              <span>在发卡平台购买卡密（管理员会将卡密上传至发卡平台）</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-primary-600 font-bold min-w-[20px]">2.</span>
              <span>复制卡密，在本页面输入后点击"充值"</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-primary-600 font-bold min-w-[20px]">3.</span>
              <span>系统验证通过后，点数立即到账</span>
            </div>
          </div>

          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
            <strong>注意：</strong>每张卡密只能使用一次，请妥善保管。如有问题请联系管理员。
          </div>

          <div className="border-t pt-4 mt-4">
            <h3 className="text-sm font-semibold mb-2">卡密类型</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>美股卡 (STOCK-US-)</span><span className="font-medium">3 点</span></div>
              <div className="flex justify-between"><span>A股卡 (STOCK-CN-)</span><span className="font-medium">1 点</span></div>
              <div className="flex justify-between"><span>点数卡 (POINTS-)</span><span className="font-medium">5/10/20 点</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
