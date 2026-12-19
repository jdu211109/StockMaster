import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Package, AlertTriangle, ArrowLeftRight, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { inventoryService } from '../services/inventoryService';
import { usePreferences } from '../services/preferences';

export default function Dashboard() {
    const { t, formatCurrency, language } = usePreferences();
    const [days, setDays] = useState(7);
    const [locationId, setLocationId] = useState('');
    const { data: summary, isLoading, error } = useQuery({
        queryKey: ['dashboardSummary', days, locationId],
        queryFn: () => inventoryService.getDashboardSummary({
            days,
            ...(locationId ? { location_id: Number(locationId) } : {}),
        }),
    });

    const { data: lowStock } = useQuery({
        queryKey: ['lowStock', locationId],
        queryFn: () => inventoryService.getLowStockAlerts(locationId ? { location_id: Number(locationId) } : {})
    });

    const { data: locations } = useQuery({
        queryKey: ['adminEntities', 'locations'],
        queryFn: inventoryService.getLocations,
    });

    const { data: transactions } = useQuery({
        queryKey: ['recentTransactions', locationId],
        queryFn: () => inventoryService.getTransactions({
            size: 10,
            ...(locationId ? { location_id: Number(locationId) } : {}),
        })
    });

    const chartData = summary?.movement?.map((day) => ({
        name: new Date(`${day.day}T00:00:00`).toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'short' }),
        in: day.stock_in,
        out: day.stock_out,
    })) || [];

    const stats = [
        { label: t('Total Products'), value: summary?.product_count || 0, icon: Package, color: '#3b82f6' },
        { label: t('Stock Value (cost)'), value: formatCurrency(summary?.stock_value), icon: DollarSign, color: '#8b5cf6' },
        { label: t('Low Stock'), value: summary?.low_stock_count ?? lowStock?.total ?? 0, icon: AlertTriangle, color: '#f59e0b' },
        { label: `${t('Transactions')} (${days} ${t('days')})`, value: summary?.transaction_count || 0, icon: ArrowLeftRight, color: '#10b981' },
    ];

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1 className="page-title">{t('Dashboard')}</h1>
                <div className="flex gap-sm">
                    <select className="input" value={days} onChange={(event) => setDays(Number(event.target.value))} aria-label="Dashboard period">
                        <option value={7}>{t('7 days')}</option>
                        <option value={30}>{t('30 days')}</option>
                        <option value={90}>{t('90 days')}</option>
                    </select>
                    <select className="input" value={locationId} onChange={(event) => setLocationId(event.target.value)} aria-label="Filter by location">
                        <option value="">{t('All locations')}</option>
                        {locations?.items?.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
                    </select>
                </div>
            </div>

            {error && <p role="alert" style={{ color: 'var(--color-danger)' }}>{error.response?.data?.detail || error.message}</p>}

            {/* Stats Grid */}
            <div className="stats-grid">
                {stats.map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="stat-card">
                        <div className="stat-icon" style={{ background: `${color}20` }}>
                            <Icon size={24} style={{ color }} />
                        </div>
                        <div className="stat-content">
                            <h3>{label}</h3>
                            <p>{isLoading ? '…' : value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Charts and Alerts */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-lg)', marginBottom: 'var(--space-xl)' }}>
                {/* Stock Movement Chart */}
                <div className="card">
                    <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-lg)' }}>{t('Stock Movement')}</h2>
                    <div style={{ height: 300 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                <XAxis dataKey="name" stroke="#64748b" />
                                <YAxis stroke="#64748b" />
                                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                                <Area type="monotone" dataKey="in" stroke="#10b981" fillOpacity={1} fill="url(#colorIn)" name={t('Stock In')} />
                                <Area type="monotone" dataKey="out" stroke="#ef4444" fillOpacity={1} fill="url(#colorOut)" name={t('Stock Out')} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="card">
                    <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                        <AlertTriangle size={20} style={{ color: 'var(--color-warning)' }} />
                        {t('Low Stock')}
                    </h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', maxHeight: 280, overflowY: 'auto' }}>
                        {lowStock?.items?.length > 0 ? (
                            lowStock.items.map((item, i) => (
                                <div key={i} style={{ 
                                    display: 'flex', 
                                    justifyContent: 'space-between', 
                                    alignItems: 'center', 
                                    padding: 'var(--space-sm)', 
                                    background: item.current_quantity <= 5 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)', 
                                    borderRadius: 'var(--radius-md)',
                                    border: item.current_quantity <= 5 ? '1px solid rgba(239, 68, 68, 0.3)' : 'none'
                                }}>
                                    <div>
                                        <div style={{ fontWeight: 500 }}>{item.product_name}</div>
                                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                                            {t('Min. level')}: {item.reorder_level}
                                        </div>
                                    </div>
                                    <span className={`badge ${item.current_quantity <= 5 ? 'badge-danger' : 'badge-warning'}`}>
                                        {item.current_quantity} {t('pcs')}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <p className="text-muted" style={{ textAlign: 'center', padding: 'var(--space-lg)' }}>
                                ✓ {t('All products are in sufficient quantity')}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Transactions */}
            <div className="card">
                <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-lg)' }}>{t('Recent Transactions')}</h2>
                <table className="table">
                    <thead>
                        <tr>
                            <th>{t('Product')}</th>
                            <th>{t('Type')}</th>
                            <th>{t('Quantity')}</th>
                            <th>{t('Reference')}</th>
                            <th>{t('Date')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions?.items?.length > 0 ? (
                            transactions.items.map((transaction) => (
                                <tr key={transaction.id}>
                                    <td>{transaction.product_name || '-'}</td>
                                    <td>
                                        <span className={`badge ${transaction.type === 'stock_in' ? 'badge-success' : 'badge-danger'}`}>
                                            {t(transaction.type === 'stock_in' ? 'Stock In' : 'Stock Out')}
                                        </span>
                                    </td>
                                    <td style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                                        {transaction.type === 'stock_in' ? (
                                            <TrendingUp size={16} style={{ color: 'var(--color-success)' }} />
                                        ) : (
                                            <TrendingDown size={16} style={{ color: 'var(--color-danger)' }} />
                                        )}
                                        {transaction.quantity}
                                    </td>
                                    <td className="text-muted">{transaction.reference || '-'}</td>
                                    <td className="text-muted">{new Date(transaction.created_at).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US')}</td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={5} className="text-center text-muted">{t('No transactions')}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
