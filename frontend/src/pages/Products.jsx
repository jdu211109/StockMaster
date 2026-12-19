import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, X, Download, AlertTriangle, Upload } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { usePreferences } from '../services/preferences';
import { useAuthStore } from '../store/authStore';

function previewCsv(text) {
    const firstLine = text.split(/\r?\n/, 1)[0] || '';
    const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;

    for (let index = 0; index < text.length; index += 1) {
        const char = text[index];
        if (char === '"' && quoted && text[index + 1] === '"') {
            field += '"';
            index += 1;
        } else if (char === '"') {
            quoted = !quoted;
        } else if (char === delimiter && !quoted) {
            row.push(field);
            field = '';
        } else if ((char === '\n' || char === '\r') && !quoted) {
            if (char === '\r' && text[index + 1] === '\n') index += 1;
            row.push(field);
            if (row.some((cell) => cell.trim())) rows.push(row);
            row = [];
            field = '';
            if (rows.length === 6) break;
        } else {
            field += char;
        }
    }

    if (rows.length < 6 && (field || row.length)) {
        row.push(field);
        if (row.some((cell) => cell.trim())) rows.push(row);
    }
    return rows;
}

export default function Products() {
    const { t, formatCurrency } = usePreferences();
    const user = useAuthStore((state) => state.user);
    const canManageProducts = user?.role === 'admin' || user?.role === 'manager';
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [importPreview, setImportPreview] = useState([]);
    const [pendingImportFile, setPendingImportFile] = useState(null);
    const [importReadError, setImportReadError] = useState('');
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['products', search],
        queryFn: () => inventoryService.getProducts({ search, size: 100 })
    });
    const { data: categories } = useQuery({
        queryKey: ['adminEntities', 'categories'],
        queryFn: inventoryService.getCategories,
    });
    const { data: suppliers } = useQuery({
        queryKey: ['adminEntities', 'suppliers'],
        queryFn: inventoryService.getSuppliers,
    });

    const createMutation = useMutation({
        mutationFn: inventoryService.createProduct,
        onSuccess: () => { 
            queryClient.invalidateQueries(['products']); 
            queryClient.invalidateQueries(['lowStock']);
            setShowModal(false); 
        }
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => inventoryService.updateProduct(id, data),
        onSuccess: () => { 
            queryClient.invalidateQueries(['products']); 
            queryClient.invalidateQueries(['lowStock']);
            setShowModal(false); 
            setEditingProduct(null); 
        }
    });

    const deleteMutation = useMutation({
        mutationFn: inventoryService.deleteProduct,
        onSuccess: () => { 
            queryClient.invalidateQueries(['products']); 
            setDeleteConfirm(null); 
        }
    });

    const importMutation = useMutation({
        mutationFn: inventoryService.importProductsCSV,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['lowStock'] });
        },
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            sku: formData.get('sku'), 
            name: formData.get('name'), 
            description: formData.get('description') || null,
            unit_price: parseFloat(formData.get('unit_price')) || 0, 
            cost_price: parseFloat(formData.get('cost_price')) || 0,
            unit: formData.get('unit') || 'pcs',
            category_id: formData.get('category_id') ? parseInt(formData.get('category_id')) : null,
            supplier_id: formData.get('supplier_id') ? parseInt(formData.get('supplier_id')) : null,
        };
        
        const stockValue = parseInt(formData.get('stock')) || 0;
        if (editingProduct) {
            data.new_stock = stockValue;
        } else {
            data.initial_stock = stockValue;
        }
        editingProduct ? updateMutation.mutate({ id: editingProduct.id, data }) : createMutation.mutate(data);
    };

    const exportToCSV = () => {
        if (!data?.items?.length) return;
        
        const headers = ['SKU', 'Name', 'Description', 'Sale Price', 'Cost Price', 'Unit', 'Stock'].map(t);
        const rows = data.items.map(p => [
            p.sku,
            p.name,
            p.description || '',
            p.unit_price,
            p.cost_price,
            p.unit || 'pcs',
            p.total_stock
        ]);
        
        const csvContent = [headers, ...rows].map(row => row.join(';')).join('\n');
        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `products_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    const handleDelete = (product) => {
        setDeleteConfirm(product);
    };

    const confirmDelete = () => {
        if (deleteConfirm) {
            deleteMutation.mutate(deleteConfirm.id);
        }
    };

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1 className="page-title">{t('Products')}</h1>
                <div className="flex gap-md">
                    {canManageProducts && (
                        <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                            <Upload size={18} /> {t('Import CSV')}
                            <input
                                type="file"
                                accept=".csv,text/csv"
                                hidden
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    if (file) {
                                        importMutation.reset();
                                        setPendingImportFile(file);
                                        setImportPreview([]);
                                        setImportReadError('');
                                        file.text().then(
                                            (text) => {
                                                const rows = previewCsv(text);
                                                setImportPreview(rows);
                                                if (!rows.length) setImportReadError(t('CSV contains no previewable rows.'));
                                            },
                                            (readError) => setImportReadError(readError.message),
                                        );
                                    }
                                    event.target.value = '';
                                }}
                            />
                        </label>
                    )}
                    <button className="btn btn-secondary" onClick={exportToCSV}>
                        <Download size={18} /> {t('Export CSV')}
                    </button>
                    {canManageProducts && <button className="btn btn-primary" onClick={() => { setEditingProduct(null); setShowModal(true); }}>
                        <Plus size={18} /> {t('Add Product')}
                    </button>}
                </div>
            </div>

            {(importMutation.error || importReadError) && (
                <div role="alert" className="card" style={{ color: 'var(--color-danger)', marginBottom: 'var(--space-lg)' }}>
                    {importReadError || (typeof importMutation.error?.response?.data?.detail === 'string'
                        ? importMutation.error.response.data.detail
                        : JSON.stringify(importMutation.error?.response?.data?.detail || importMutation.error?.message))}
                </div>
            )}
            {importMutation.data && (
                <div className="card" role="status" style={{ marginBottom: 'var(--space-lg)' }}>
                    Imported {importMutation.data.imported} products.
                </div>
            )}

            {pendingImportFile && importPreview.length > 0 && (
                <div className="modal-overlay" onClick={() => { setPendingImportFile(null); setImportPreview([]); }}>
                    <div className="modal slide-up" onClick={(event) => event.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{t('Preview CSV import')}</h2>
                            <button className="btn btn-secondary" onClick={() => { setPendingImportFile(null); setImportPreview([]); }}><X size={20} /></button>
                        </div>
                        <p className="text-muted">{pendingImportFile.name} — {t('first five data rows')}</p>
                        <div style={{ overflowX: 'auto' }}>
                            <table className="table">
                                <thead><tr>{importPreview[0].map((cell, index) => <th key={`${cell}-${index}`}>{cell}</th>)}</tr></thead>
                                <tbody>
                                    {importPreview.slice(1).map((row, rowIndex) => (
                                        <tr key={rowIndex}>
                                            {importPreview[0].map((_, columnIndex) => <td key={columnIndex}>{row[columnIndex] || '-'}</td>)}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {importMutation.error && <p role="alert" style={{ color: 'var(--color-danger)' }}>
                            {JSON.stringify(importMutation.error.response?.data?.detail || importMutation.error.message)}
                        </p>}
                        <div className="form-actions">
                            <button className="btn btn-secondary" onClick={() => { setPendingImportFile(null); setImportPreview([]); }}>Cancel</button>
                            <button
                                className="btn btn-primary"
                                disabled={importMutation.isPending || importPreview.length < 2}
                                onClick={() => importMutation.mutate(pendingImportFile, {
                                    onSuccess: () => { setPendingImportFile(null); setImportPreview([]); },
                                })}
                            >{importMutation.isPending ? t('Importing...') : t('Import products')}</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                <div style={{ position: 'relative' }}>
                    <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                    <input 
                        type="text" 
                        className="input" 
                        style={{ paddingLeft: 40 }} 
                        placeholder={t('Search products...')}
                        value={search} 
                        onChange={(e) => setSearch(e.target.value)} 
                    />
                </div>
            </div>

            <div className="card">
                {isLoading ? (
                    <p className="text-muted text-center">Loading...</p>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>{t('SKU')}</th>
                                <th>{t('Name')}</th>
                                <th>{t('Price')}</th>
                                <th>{t('Cost')}</th>
                                <th>{t('Stock')}</th>
                                {canManageProducts && <th>{t('Actions')}</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {data?.items?.map((p) => (
                                <tr key={p.id}>
                                    <td style={{ fontFamily: 'monospace' }}>{p.sku}</td>
                                    <td>
                                        <div>{p.name}</div>
                                        {p.description && (
                                            <div className="text-muted" style={{ fontSize: '0.85em' }}>
                                                {p.description.substring(0, 50)}{p.description.length > 50 ? '...' : ''}
                                            </div>
                                        )}
                                    </td>
                                    <td>{formatCurrency(p.unit_price)}</td>
                                    <td className="text-muted">{formatCurrency(p.cost_price)}</td>
                                    <td>
                                        <span className={`badge ${p.total_stock < 10 ? 'badge-danger' : p.total_stock < 20 ? 'badge-warning' : 'badge-success'}`}>
                                            {p.total_stock} {p.unit || 'pcs'}
                                        </span>
                                    </td>
                                    {canManageProducts && <td>
                                        <div className="flex gap-sm">
                                            <button 
                                                className="btn btn-secondary" 
                                                style={{ padding: '0.25rem 0.5rem' }} 
                                                onClick={() => { setEditingProduct(p); setShowModal(true); }}
                                                title="Edit"
                                            >
                                                <Edit size={16} />
                                            </button>
                                            <button 
                                                className="btn btn-danger" 
                                                style={{ padding: '0.25rem 0.5rem' }} 
                                                onClick={() => handleDelete(p)}
                                                title="Delete"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>}
                                </tr>
                            ))}
                            {!data?.items?.length && (
                                <tr>
                                    <td colSpan={canManageProducts ? 6 : 5} className="text-center text-muted">
                                        {t('No products found')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Modal: Add/Edit Product */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal slide-up" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{editingProduct ? t('Edit Product') : t('Add Product')}</h2>
                            <button className="btn btn-secondary" style={{ padding: '0.25rem' }} onClick={() => setShowModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">{t('SKU')}</label>
                                <input name="sku" className="input" required defaultValue={editingProduct?.sku} placeholder="e.g. PRD-001" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Name')}</label>
                                <input name="name" className="input" required defaultValue={editingProduct?.name} placeholder={t('Product name')} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Description')}</label>
                                <textarea name="description" className="input" rows={2} defaultValue={editingProduct?.description} placeholder={t('Product description (optional)')} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
                                <div className="form-group">
                                    <label className="form-label">{t('Sale Price')}</label>
                                    <input name="unit_price" type="number" step="0.01" className="input" defaultValue={editingProduct?.unit_price || 0} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">{t('Cost Price')}</label>
                                    <input name="cost_price" type="number" step="0.01" className="input" defaultValue={editingProduct?.cost_price || 0} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Unit of Measure')}</label>
                                <select name="unit" className="input" defaultValue={editingProduct?.unit || 'pcs'}>
                                    <option value="pcs">Pieces (pcs)</option>
                                    <option value="kg">Kilograms (kg)</option>
                                    <option value="l">Liters (l)</option>
                                    <option value="m">Meters (m)</option>
                                    <option value="box">Boxes (box)</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Category')}</label>
                                <select name="category_id" className="input" defaultValue={editingProduct?.category_id || ''}>
                                    <option value="">{t('No category')}</option>
                                    {categories?.items?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Supplier')}</label>
                                <select name="supplier_id" className="input" defaultValue={editingProduct?.supplier_id || ''}>
                                    <option value="">{t('No supplier')}</option>
                                    {suppliers?.items?.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">
                                    {editingProduct ? t('Stock on Hand') : t('Initial Stock')}
                                </label>
                                <input 
                                    name="stock" 
                                    type="number" 
                                    min="0" 
                                    className="input" 
                                    defaultValue={editingProduct?.total_stock || 0} 
                                    placeholder={t('Quantity')}
                                />
                            </div>
                            <div className="form-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    {t('Cancel')}
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    {editingProduct ? t('Save') : t('Create')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Delete Confirmation */}
            {deleteConfirm && (
                <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
                    <div className="modal slide-up" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400 }}>
                        <div className="modal-header">
                            <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <AlertTriangle size={20} style={{ color: 'var(--color-danger)' }} />
                                {t('Delete Product?')}
                            </h2>
                            <button className="btn btn-secondary" style={{ padding: '0.25rem' }} onClick={() => setDeleteConfirm(null)}>
                                <X size={20} />
                            </button>
                        </div>
                        <p style={{ marginBottom: 'var(--space-lg)' }}>
                            {t('Are you sure you want to delete')} <strong>"{deleteConfirm.name}"</strong>?
                            {t('This action cannot be undone.')}
                        </p>
                        <div className="form-actions">
                            <button type="button" className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>
                                {t('Cancel')}
                            </button>
                            <button type="button" className="btn btn-danger" onClick={confirmDelete}>
                                {t('Delete')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
