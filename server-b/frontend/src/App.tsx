import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/layout/Header';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CardRecharge from './pages/CardRecharge';
import Analysis from './pages/Analysis';
import TaskHistory from './pages/TaskHistory';
import AdminCards from './pages/admin/AdminCards';
import Toast from './components/ui/Toast';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/recharge" element={<CardRecharge />} />
            <Route path="/analysis" element={<Analysis />} />
            <Route path="/history" element={<TaskHistory />} />
            <Route path="/admin/cards" element={<AdminCards />} />
          </Routes>
        </main>
        <Toast />
      </div>
    </BrowserRouter>
  );
}
