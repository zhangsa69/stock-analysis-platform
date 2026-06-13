import { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Send, AlertTriangle, TrendingUp, BarChart3 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { userApi, analysisApi } from '../services/api';
import { toast } from '../components/ui/Toast';
import type { PointsInfo, AnalysisSubmitResponse } from '../types';

export default function Analysis() {
  const { isAuthenticated, updatePoints } = useAuthStore();
  const [market, setMarket] = useState<'US' | 'CN'>('US');
  const [stockName, setStockName] = useState('');
  const [stockCode, setStockCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisSubmitResponse | null>(null);
  const [pointsInfo, setPointsInfo] = useState<PointsInfo | null>(null);
  const [showInsufficient, setShowInsufficient] = useState(false);

  useEffect(() => {
    userApi.getPoints().then((res) => {
      setPointsInfo(res);
      updatePoints(res.points);
    });
  }, []);

  if (!isAuthenticated) return <Navigate to="/login" />;

  const price = market === 'US' ? 3 : 1;
  const priceLabel = market === 'US' ? '美股 (3 点/次)' : 'A 股 (1 点/次)';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stockName.trim() || !stockCode.trim()) {
      toast.error('请填写股票名称和代码');
      return;
    }

    // 检查点数
    const currentPoints = pointsInfo?.points ?? 0;
    if (currentPoints < price) {
      setShowInsufficient(true);
      toast.error('点数不足，请充值');
      return;
    }

    setShowInsufficient(false);
    setLoading(true);
    setResult(null);

    try {
      const res = await analysisApi.submit({
        market,
        stock_name: stockName.trim(),
        stock_code: stockCode.trim(),
      });
      setResult(res);
      // 刷新点数
      const info = await userApi.getPoints();
      setPointsInfo(info);
      updatePoints(res.points_remaining);
      toast.success('分析已提交！结果将发送至您的邮箱');
      setStockName('');
      setStockCode('');
    } catch (err: any) {
      toast.error(err.message || '提交失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-2">提交分析</h1>
      <p className="text-gray-500 mb-8">选择市场，输入股票信息，AI 自动分析后发送报告到您的邮箱</p>

      <div className="grid md:grid-cols-2 gap-8">
        {/* 提交表单 */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <BarChart3 className="w-8 h-8 text-primary-600" />
            <h2 className="text-lg font-semibold">分析表单 · {priceLabel}</h2>
          </div>

          {/* 点数不足弹窗 */}
          {showInsufficient && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-red-800 mb-1">点数不足</div>
                <div className="text-sm text-red-700 mb-2">
                  需要 <strong>{price} 点</strong>，当前 <strong>{pointsInfo?.points ?? 0} 点</strong>
                </div>
                <Link to="/recharge" className="text-sm text-primary-600 underline font-medium">
                  去充值 →
                </Link>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 市场选择 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">选择市场</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setMarket('US')}
                  className={`flex-1 py-3 px-4 rounded-xl border-2 font-medium transition-all ${
                    market === 'US'
                      ? 'border-primary-600 bg-primary-50 text-primary-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  🇺🇸 美股 (3点)
                </button>
                <button
                  type="button"
                  onClick={() => setMarket('CN')}
                  className={`flex-1 py-3 px-4 rounded-xl border-2 font-medium transition-all ${
                    market === 'CN'
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  🇨🇳 A股 (1点)
                </button>
              </div>
            </div>

            {/* 股票名称 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">股票名称</label>
              <input
                type="text"
                value={stockName}
                onChange={(e) => setStockName(e.target.value)}
                className="input-field"
                placeholder={market === 'US' ? '如 Apple、Tesla' : '如 贵州茅台、宁德时代'}
              />
            </div>

            {/* 股票代码 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">股票代码</label>
              <input
                type="text"
                value={stockCode}
                onChange={(e) => setStockCode(e.target.value)}
                className="input-field"
                placeholder={market === 'US' ? '如 AAPL、TSLA' : '如 600519、300750'}
              />
            </div>

            {/* 点数信息 */}
            <div className="p-3 bg-gray-50 rounded-lg text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">当前点数</span>
                <span className="font-semibold">{pointsInfo?.points ?? '...'} 点</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray-500">本次消耗</span>
                <span className="font-semibold text-primary-600">-{price} 点</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray-500">剩余点数</span>
                <span className={`font-semibold ${(pointsInfo?.points ?? 0) - price < 0 ? 'text-red-500' : 'text-green-600'}`}>
                  {(pointsInfo?.points ?? 0) - price} 点
                </span>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              <Send className="w-5 h-5" />
              {loading ? '提交中...' : '提交分析'}
            </button>
          </form>

          {result && (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-xl">
              <div className="font-semibold text-green-800 mb-1">✅ 提交成功</div>
              <div className="text-sm text-green-700 space-y-1">
                <p>{result.message}</p>
                <p className="text-xs text-green-600 mt-2">任务ID: {result.task_id}</p>
              </div>
            </div>
          )}
        </div>

        {/* 提示 */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">使用提示</h2>
          <div className="space-y-4 text-sm text-gray-600">
            <div className="flex items-start gap-3">
              <span className="text-blue-500 text-lg">1</span>
              <p>选择股票所在市场（美股或 A 股），不同市场消耗的点数不同。</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-500 text-lg">2</span>
              <p>输入股票名称和代码，系统会交给 Hermes AI 引擎进行深度分析。</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-500 text-lg">3</span>
              <p>分析完成后，报告将自动发送到您的注册邮箱。通常需要 1-5 分钟。</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-500 text-lg">4</span>
              <p>点数不足时系统会阻止提交，请先到「卡密充值」页面充值。</p>
            </div>
          </div>

          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
            <strong>⚠️ 免责声明：</strong>以上分析结果由 AI 生成，仅供学习和参考，不构成投资建议。投资有风险，入市需谨慎。
          </div>
        </div>
      </div>
    </div>
  );
}
