import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Shield, Plus, Download, Search, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { adminCardApi } from '../../services/api';
import { toast } from '../../components/ui/Toast';
import type { CardKeyItem, GenerateCardsRequest } from '../../types';

const typeLabels: Record<string, string> = {
  us_stock: '美股卡 (3点)',
  cn_stock: 'A股卡 (1点)',
  points: '点数卡',
};

export default function AdminCards() {
  const { isAuthenticated, isAdmin } = useAuthStore();
  const [cards, setCards] = useState<CardKeyItem[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // 生成表单
  const [genType, setGenType] = useState<string>('us_stock');
  const [genValue, setGenValue] = useState(3);
  const [genCount, setGenCount] = useState(10);
  const [genPrefix, setGenPrefix] = useState('STOCK');
  const [genLoading, setGenLoading] = useState(false);

  useEffect(() => {
    loadCards();
  }, [statusFilter]);

  if (!isAuthenticated || !isAdmin) return <Navigate to="/" />;

  const loadCards = async () => {
    setLoading(true);
    try {
      const res = await adminCardApi.list(statusFilter, 50, 0);
      setCards(res.items);
      setTotal(res.total);
    } catch (err: any) {
      toast.error(err.message || '加载失败');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (genCount < 1 || genCount > 1000) {
      toast.error('数量范围 1-1000');
      return;
    }
    setGenLoading(true);
    try {
      const res = await adminCardApi.generate({
        type: genType,
        value: genValue,
        count: genCount,
        prefix: genPrefix,
      });
      // 下载 CSV
      const blob = new Blob(['\uFEFF' + res.csv_content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`成功生成 ${genCount} 张卡密，CSV 已自动下载`);
      loadCards();
    } catch (err: any) {
      toast.error(err.message || '生成失败');
    } finally {
      setGenLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const csv = await adminCardApi.export('active');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `card_keys_active_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV 已导出');
    } catch (err: any) {
      toast.error(err.message || '导出失败');
    }
  };

  const statusLabel = (s: string) => ({
    active: '有效', used: '已使用', expired: '已过期',
  }[s] || s);

  const statusColor = (s: string) => ({
    active: 'text-green-600 bg-green-50', used: 'text-gray-500 bg-gray-100', expired: 'text-red-500 bg-red-50',
  }[s] || '');

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 mb-8">
        <Shield className="w-8 h-8 text-orange-600" />
        <div>
          <h1 className="text-2xl font-bold">管理后台 · 卡密管理</h1>
          <p className="text-gray-500">批量生成卡密、导出 CSV、上传到发卡平台</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* 生成卡密 */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-primary-600" />
            批量生成卡密
          </h2>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">卡密类型</label>
              <select
                value={genType}
                onChange={(e) => {
                  setGenType(e.target.value);
                  setGenValue(e.target.value === 'us_stock' ? 3 : e.target.value === 'cn_stock' ? 1 : 10);
                  setGenPrefix(
                    e.target.value === 'us_stock' ? 'STOCK-US' :
                    e.target.value === 'cn_stock' ? 'STOCK-CN' : 'POINTS'
                  );
                }}
                className="input-field mt-1"
              >
                <option value="us_stock">美股卡 (3点/次)</option>
                <option value="cn_stock">A股卡 (1点/次)</option>
                <option value="points">通用点数卡</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">面值 (点数)</label>
              <input
                type="number"
                value={genValue}
                onChange={(e) => setGenValue(Number(e.target.value))}
                min={1}
                className="input-field mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">数量 (1-1000)</label>
                <input
                  type="number"
                  value={genCount}
                  onChange={(e) => setGenCount(Number(e.target.value))}
                  min={1}
                  max={1000}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">卡密前缀</label>
                <input
                  type="text"
                  value={genPrefix}
                  onChange={(e) => setGenPrefix(e.target.value.toUpperCase())}
                  maxLength={8}
                  className="input-field mt-1"
                />
              </div>
            </div>
            <button onClick={handleGenerate} disabled={genLoading} className="btn-primary w-full flex items-center justify-center gap-2">
              <Plus className="w-5 h-5" />
              {genLoading ? '生成中...' : `生成 ${genCount} 张卡密并下载 CSV`}
            </button>
          </div>
        </div>

        {/* 卡密列表 */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Search className="w-5 h-5 text-gray-500" />
              卡密列表
              <span className="text-sm text-gray-400 font-normal">(共 {total} 张)</span>
            </h2>
            <div className="flex gap-2">
              <button onClick={handleExport} className="btn-outline !py-1.5 !px-3 !text-xs">
                <Download className="w-4 h-4 mr-1 inline" />导出 CSV
              </button>
              <button onClick={loadCards} className="btn-outline !py-1.5 !px-3 !text-xs">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 状态筛选 */}
          <div className="flex gap-2 mb-4">
            {['all', 'active', 'used', 'expired'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                  statusFilter === s
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {s === 'all' ? '全部' : statusLabel(s)}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-400">加载中...</div>
          ) : cards.length === 0 ? (
            <div className="text-center py-8 text-gray-400">无数据</div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {cards.map((card) => (
                <div key={card.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                  <div>
                    <div className="font-mono text-xs">{card.code}</div>
                    <div className="text-gray-500 text-xs mt-0.5">
                      {typeLabels[card.type] || card.type} · {card.value} 点
                      {card.created_at && ` · ${new Date(card.created_at).toLocaleDateString('zh-CN')}`}
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(card.status)}`}>
                    {statusLabel(card.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
