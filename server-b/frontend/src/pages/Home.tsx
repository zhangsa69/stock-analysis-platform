import { Link } from 'react-router-dom';
import { BarChart3, CreditCard, Mail, Zap, TrendingUp, Shield } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Home() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-7xl mx-auto px-4 py-20 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-6">
            AI 驱动的股票分析平台
          </h1>
          <p className="text-xl text-primary-100 mb-10 max-w-2xl mx-auto">
            美股 3 点/次 · A 股 1 点/次 · 分析结果直达邮箱
          </p>
          <div className="flex gap-4 justify-center">
            {isAuthenticated ? (
              <Link to="/dashboard" className="bg-white text-primary-700 px-8 py-4 rounded-xl font-bold text-lg hover:bg-primary-50 transition-colors shadow-lg">
                进入控制台
              </Link>
            ) : (
              <>
                <Link to="/register" className="bg-white text-primary-700 px-8 py-4 rounded-xl font-bold text-lg hover:bg-primary-50 transition-colors shadow-lg">
                  免费注册
                </Link>
                <Link to="/login" className="border-2 border-white text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/10 transition-colors">
                  登录
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 特点 */}
      <section className="max-w-7xl mx-auto px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center mb-16">为什么选择我们？</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: <Zap className="w-8 h-8 text-primary-600" />,
              title: 'AI 深度分析',
              desc: 'Hermes AI 引擎驱动，覆盖美股和 A 股，智能分析技术面与基本面。',
            },
            {
              icon: <Mail className="w-8 h-8 text-primary-600" />,
              title: '报告直达邮箱',
              desc: '分析完成后自动发送详细报告到您的注册邮箱，随时随地查看。',
            },
            {
              icon: <CreditCard className="w-8 h-8 text-primary-600" />,
              title: '卡密充值 · 安全便捷',
              desc: '通过发卡平台购买卡密即可充值点数，1 点 = 1 元，按需使用无负担。',
            },
          ]}
          .map((item, i) => (
            <div key={i} className="card text-center hover:shadow-md transition-shadow">
              <div className="flex justify-center mb-4">{item.icon}</div>
              <h3 className="text-xl font-semibold mb-3">{item.title}</h3>
              <p className="text-gray-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 定价 */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-4">透明定价</h2>
          <p className="text-gray-500 text-center mb-12">1 点 = 1 元，卡密充值，即充即用</p>
          <div className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto">
            <div className="card border-2 border-primary-200 text-center hover:border-primary-400 transition-colors">
              <div className="text-primary-600 font-bold text-lg mb-2">🇺🇸 美股分析</div>
              <div className="text-4xl font-bold text-gray-900 mb-3">3 <span className="text-lg text-gray-500">点/次</span></div>
              <p className="text-gray-500">Hermes 美股 AI 深度分析</p>
            </div>
            <div className="card border-2 border-orange-200 text-center hover:border-orange-400 transition-colors">
              <div className="text-orange-600 font-bold text-lg mb-2">🇨🇳 A 股分析</div>
              <div className="text-4xl font-bold text-gray-900 mb-3">1 <span className="text-lg text-gray-500">点/次</span></div>
              <p className="text-gray-500">Hermes A 股 AI 深度分析</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
        <p>© 2024 股票分析平台 · AI 驱动 · 仅供参考不构成投资建议</p>
      </footer>
    </div>
  );
}
