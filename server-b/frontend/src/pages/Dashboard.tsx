import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Wallet, TrendingUp, History, CreditCard, BarChart3 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { userApi } from '../services/api';
import type { PointsInfo } from '../types';

export default function Dashboard() {
  const { isAuthenticated, user, updatePoints } = useAuthStore();
  const [pointsInfo, setPointsInfo] = useState<PointsInfo | null>(null);

  useEffect(() => {
    userApi.getPoints().then((res) => {
      setPointsInfo(res);
      updatePoints(res.points);
    });
  }, []);

  if (!isAuthenticated) return <Navigate to="/login" />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">控制台</h1>

      {/* 点数卡片 */}
      <div className="grid md:grid-cols-3 gap-6 mb-10">
        <div className="card bg-gradient-to-br from-primary-600 to-primary-700 text-white">
          <div className="flex items-center gap-3 mb-3">
            <Wallet className="w-6 h-6" />
            <span className="text-primary-100">账户点数</span>
          </div>
          <div className="text-4xl font-bold">{pointsInfo?.points ?? '...'}</div>
          <div className="text-primary-200 text-sm mt-1">1 点 = 1 元</div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <BarChart3 className="w-6 h-6 text-primary-600" />
            <span className="text-gray-500">美股 (3点/次)</span>
          </div>
          <div className={`text-2xl font-bold ${pointsInfo?.can_analyze_us ? 'text-green-600' : 'text-red-500'}`}>
            {pointsInfo?.can_analyze_us ? '可分析' : '点数不足'}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <TrendingUp className="w-6 h-6 text-orange-600" />
            <span className="text-gray-500">A股 (1点/次)</span>
          </div>
          <div className={`text-2xl font-bold ${pointsInfo?.can_analyze_cn ? 'text-green-600' : 'text-red-500'}`}>
            {pointsInfo?.can_analyze_cn ? '可分析' : '点数不足'}
          </div>
        </div>
      </div>

      {/* 快捷操作 */}
      <h2 className="text-lg font-semibold mb-4">快捷操作</h2>
      <div className="grid md:grid-cols-3 gap-4">
        <Link to="/analysis" className="card hover:shadow-md transition-shadow group cursor-pointer block">
          <TrendingUp className="w-8 h-8 text-primary-600 mb-3 group-hover:scale-110 transition-transform" />
          <h3 className="font-semibold">提交分析</h3>
          <p className="text-sm text-gray-500 mt-1">输入股票信息，AI 智能分析</p>
        </Link>

        <Link to="/recharge" className="card hover:shadow-md transition-shadow group cursor-pointer block">
          <CreditCard className="w-8 h-8 text-green-600 mb-3 group-hover:scale-110 transition-transform" />
          <h3 className="font-semibold">卡密充值</h3>
          <p className="text-sm text-gray-500 mt-1">输入卡密，立即充值点数</p>
        </Link>

        <Link to="/history" className="card hover:shadow-md transition-shadow group cursor-pointer block">
          <History className="w-8 h-8 text-purple-600 mb-3 group-hover:scale-110 transition-transform" />
          <h3 className="font-semibold">分析历史</h3>
          <p className="text-sm text-gray-500 mt-1">查看历史记录和任务状态</p>
        </Link>
      </div>
    </div>
  );
}
