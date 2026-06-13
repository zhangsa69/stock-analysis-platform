import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { History, Clock, CheckCircle2, Loader2, XCircle, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { analysisApi } from '../services/api';
import type { TaskItem } from '../types';

const statusConfig: Record<string, { icon: JSX.Element; label: string; color: string }> = {
  queued: { icon: <Clock className="w-4 h-4" />, label: '排队中', color: 'text-blue-500' },
  processing: { icon: <Loader2 className="w-4 h-4 animate-spin" />, label: '分析中', color: 'text-orange-500' },
  completed: { icon: <CheckCircle2 className="w-4 h-4" />, label: '已完成', color: 'text-green-500' },
  failed: { icon: <XCircle className="w-4 h-4" />, label: '失败', color: 'text-red-500' },
  dead: { icon: <AlertCircle className="w-4 h-4" />, label: '死信', color: 'text-gray-500' },
};

export default function TaskHistory() {
  const { isAuthenticated } = useAuthStore();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const res = await analysisApi.listTasks(50, 0);
      setTasks(res.items);
    } catch (err) {
      console.error('加载任务失败', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) return <Navigate to="/login" />;

  const marketLabel = (m: string) => (m === 'US' ? '🇺🇸 美股' : '🇨🇳 A股');

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">分析历史</h1>
          <p className="text-gray-500 mt-1">查看历史分析记录和任务状态</p>
        </div>
        <button onClick={loadTasks} className="btn-outline !py-2 !px-4 !text-sm">
          刷新
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          加载中...
        </div>
      ) : tasks.length === 0 ? (
        <div className="card text-center py-12">
          <History className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无分析记录</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const cfg = statusConfig[task.status] || statusConfig.dead;
            return (
              <div key={task.id} className="card flex items-center justify-between hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4">
                  <div className={`${cfg.color}`}>{cfg.icon}</div>
                  <div>
                    <div className="font-medium">
                      {marketLabel(task.market)} · {task.stock_name}
                    </div>
                    <div className="text-sm text-gray-400 flex items-center gap-3 mt-0.5">
                      <span>{task.stock_code}</span>
                      <span>·</span>
                      <span>-{task.points_used} 点</span>
                      {task.created_at && (
                        <>
                          <span>·</span>
                          <span>{new Date(task.created_at).toLocaleString('zh-CN')}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {task.status === 'failed' && task.error_message && (
                    <span className="text-xs text-red-400 max-w-[200px] truncate hidden md:inline">
                      {task.error_message}
                    </span>
                  )}
                  <span className={`text-sm font-medium ${cfg.color} flex items-center gap-1`}>
                    {cfg.icon}
                    {cfg.label}
                    {task.status === 'failed' && <> ({task.retry_count}/3)</>}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
