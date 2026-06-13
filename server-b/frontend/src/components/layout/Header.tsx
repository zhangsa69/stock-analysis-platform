import { Link, useNavigate } from 'react-router-dom';
import { BarChart3, LogOut, User, Shield } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function Header() {
  const { isAuthenticated, user, isAdmin, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 text-primary-600 font-bold text-xl">
            <BarChart3 className="w-7 h-7" />
            <span>股票分析</span>
          </Link>

          {/* 导航 */}
          <nav className="flex items-center gap-6">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="text-gray-600 hover:text-primary-600 transition-colors">
                  控制台
                </Link>
                <Link to="/analysis" className="text-gray-600 hover:text-primary-600 transition-colors">
                  分析
                </Link>
                <Link to="/recharge" className="text-gray-600 hover:text-primary-600 transition-colors">
                  充值
                </Link>
                <Link to="/history" className="text-gray-600 hover:text-primary-600 transition-colors">
                  历史
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin/cards"
                    className="flex items-center gap-1 text-orange-600 hover:text-orange-700 font-medium"
                  >
                    <Shield className="w-4 h-4" />
                    管理
                  </Link>
                )}

                <div className="flex items-center gap-3 ml-4 pl-4 border-l border-gray-200">
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <User className="w-4 h-4" />
                      {user?.email}
                    </div>
                    <div className="text-xs text-primary-600 font-medium">
                      {user?.points ?? 0} 点
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                    title="退出登录"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-600 hover:text-primary-600 transition-colors">
                  登录
                </Link>
                <Link
                  to="/register"
                  className="btn-primary !px-4 !py-2 !text-sm"
                >
                  注册
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
