import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X, TrendingUp, TrendingDown, Download } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { usePreferences } from '../services/preferences';

export default function Transactions() {
    const { t, language } = usePreferences();
    const [showModal, setShowModal] = useState(false);
    const [filter, setFilter] = useState({ type: '' });
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['transactions', filter],
        queryFn: () => {
            const params = { size: 100 };
            if (filter.type) params.type = filter.type;
            return inventoryService.getTransactions(params);
        }
    });

    const { data: products } = useQuery({ 
        queryKey: ['products'], 
        queryFn: () => inventoryService.getProducts({ size: 100 }) 
    });
    const { data: locations } = useQuery({
        queryKey: ['adminEntities', 'locations'],
        queryFn: inventoryService.getLocations,
    });

    const createMutation = useMutation({
        mutationFn: inventoryService.createTransaction,
        onSuccess: () => { 
            queryClient.invalidateQueries(['transactions']); 
            queryClient.invalidateQueries(['products']);
            queryClient.invalidateQueries(['lowStock']);
            setShowModal(false); 
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            product_id: parseInt(formData.get('product_id')),
            location_id: parseInt(formData.get('location_id')),
            type: formData.get('type'),
            quantity: parseInt(formData.get('quantity')),
            reference: formData.get('reference') || null,
            notes: formData.get('notes') || null,
        };
        createMutation.mutate(data);
    };

    const exportToCSV = () => {
        if (!data?.items?.length) return;
        
        const headers = ['Date', 'Type', 'Product', 'Quantity', 'Reference', 'Notes'].map(t);
        const rows = data.items.map(t => [
            new Date(t.created_at).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US'),
            t.type === 'stock_in' ? 'Stock In' : 'Stock Out',
            t.product_name,
            t.quantity,
            t.reference || '',
            t.notes || ''
        ]);
        
        const csvContent = [headers, ...rows].map(row => row.join(';')).join('\n');
        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    const getTypeBadge = (type) => {
        if (type === 'stock_in') {
            return <span className="badge badge-success">{t('Stock In')}</span>;
        }
        return <span className="badge badge-danger">{t('Stock Out')}</span>;
    };

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1 className="page-title">{t('Stock In / Stock Out')}</h1>
                <div className="flex gap-md">
                    <button className="btn btn-secondary" onClick={exportToCSV}>
                        <Download size={18} /> {t('Export CSV')}
                    </button>
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={18} /> {t('New Transaction')}
                    </button>
                </div>
            </div>

            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                <div className="flex gap-md">
                    <select 
                        className="input" 
                        style={{ width: 200 }} 
                        value={filter.type} 
                        onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                    >
                        <option value="">{t('All Transactions')}</option>
                        <option value="stock_in">{t('Stock In')}</option>
                        <option value="stock_out">{t('Stock Out')}</option>
                    </select>
                </div>
            </div>

            <div className="card">
                {isLoading ? (
                    <p className="text-muted text-center">Loading...</p>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>{t('Date')}</th>
                                <th>{t('Type')}</th>
                                <th>{t('Product')}</th>
                                <th>{t('Quantity')}</th>
                                <th>{t('Reference')}</th>
                                <th>{t('Notes')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data?.items?.map((t) => (
                                <tr key={t.id}>
                                    <td className="text-muted">
                                        {new Date(t.created_at).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US')}
                                    </td>
                                    <td>{getTypeBadge(t.type)}</td>
                                    <td>{t.product_name}</td>
                                    <td className="flex items-center gap-xs">
                                        {t.type === 'stock_in' ? (
                                            <TrendingUp size={16} style={{ color: 'var(--color-success)' }} />
                                        ) : (
                                            <TrendingDown size={16} style={{ color: 'var(--color-danger)' }} />
                                        )}
                                        <strong>{t.quantity}</strong>
                                    </td>
                                    <td className="text-muted">{t.reference || '-'}</td>
                                    <td className="text-muted">{t.notes || '-'}</td>
                                </tr>
                            ))}
                            {!data?.items?.length && (
                                <tr>
                                    <td colSpan={6} className="text-center text-muted">
                                        {t('No transactions')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal slide-up" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{t('New Transaction')}</h2>
                            <button 
                                className="btn btn-secondary" 
                                style={{ padding: '0.25rem' }} 
                                onClick={() => setShowModal(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">{t('Transaction Type')}</label>
                                <select name="type" className="input" required>
                                    <option value="stock_in">{t('Stock In')}</option>
                                    <option value="stock_out">{t('Stock Out')}</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Location')}</label>
                                <select name="location_id" className="input" required>
                                    <option value="">{t('Select location')}</option>
                                    {locations?.items?.map((location) => (
                                        <option key={location.id} value={location.id}>{location.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Product')}</label>
                                <select name="product_id" className="input" required>
                                    <option value="">{t('Select product')}</option>
                                    {products?.items?.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} ({p.sku}) - Stock: {p.total_stock}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Quantity')}</label>
                                <input 
                                    name="quantity" 
                                    type="number" 
                                    className="input" 
                                    required 
                                    min="1" 
                                    placeholder="Enter quantity"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Reference (invoice, receipt, etc.)')}</label>
                                <input 
                                    name="reference" 
                                    className="input" 
                                    placeholder={t('Document number')}
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Notes')}</label>
                                <textarea 
                                    name="notes" 
                                    className="input" 
                                    rows={2} 
                                    placeholder={t('Additional information')}
                                />
                            </div>
                            <div className="form-actions">
                                <button 
                                    type="button" 
                                    className="btn btn-secondary" 
                                    onClick={() => setShowModal(false)}
                                >
                                    {t('Cancel')}
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    {t('Create')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
