import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Transactions from './pages/Transactions';
import AdminManagement from './pages/AdminManagement';
import Replenishment from './pages/Replenishment';
import UserManagement from './pages/UserManagement';
import Settings from './pages/Settings';

function ProtectedRoute({ children }) {
    const { isAuthenticated, isLoading } = useAuthStore();

    if (isLoading) {
        return (
            <div className="flex items-center" style={{ justifyContent: 'center', minHeight: '100vh' }}>
                <div className="text-muted">Loading...</div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

function RoleRoute({ roles, children }) {
    const { user } = useAuthStore();
    return roles.includes(user?.role) ? children : <Navigate to="/" replace />;
}

function App() {
    const { initialize, isLoading } = useAuthStore();

    useEffect(() => {
        initialize();
    }, [initialize]);

    if (isLoading) {
        return (
            <div className="flex items-center" style={{ justifyContent: 'center', minHeight: '100vh' }}>
                <div className="text-muted">Loading...</div>
            </div>
        );
    }

    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route
                path="/*"
                element={
                    <ProtectedRoute>
                        <Layout>
                            <Routes>
                                <Route path="/" element={<Dashboard />} />
                                <Route path="/products" element={<Products />} />
                                <Route path="/transactions" element={<Transactions />} />
                                <Route path="/admin" element={<RoleRoute roles={['admin', 'manager']}><AdminManagement /></RoleRoute>} />
                                <Route path="/replenishment" element={<RoleRoute roles={['admin', 'manager']}><Replenishment /></RoleRoute>} />
                                <Route path="/users" element={<RoleRoute roles={['admin']}><UserManagement /></RoleRoute>} />
                                <Route path="/settings" element={<Settings />} />
                            </Routes>
                        </Layout>
                    </ProtectedRoute>
                }
            />
        </Routes>
    );
}

export default App;
