import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, PackagePlus } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { usePreferences } from '../services/preferences';

export default function Replenishment() {
    const { t } = usePreferences();
    const [page, setPage] = useState(1);
    const queryClient = useQueryClient();
    const [reorder, setReorder] = useState({});
    const { data, isLoading, error } = useQuery({
        queryKey: ['inventory', page],
        queryFn: () => inventoryService.getInventory({ page, size: 50 }),
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data: update }) => inventoryService.updateInventory(id, update),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['inventory'] });
            queryClient.invalidateQueries({ queryKey: ['lowStock'] });
        },
    });
    const receiveMutation = useMutation({
        mutationFn: inventoryService.createTransaction,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['lowStock'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['recentTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['inventory'] });
        },
    });
    const mutationError = updateMutation.error || receiveMutation.error;

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1 className="page-title">{t('Replenishment')}</h1>
            </div>
            {mutationError && <p role="alert" style={{ color: 'var(--color-danger)' }}>{mutationError.response?.data?.detail || mutationError.message}</p>}
            <div className="card">
                {isLoading ? <p className="text-muted">Loading...</p> : error ? (
                    <p role="alert" style={{ color: 'var(--color-danger)' }}>{error.response?.data?.detail || error.message}</p>
                ) : data?.items?.length ? (
                    <>
                    <table className="table">
                        <thead>
                            <tr><th>{t('Product')}</th><th>{t('Location')}</th><th>{t('On hand')}</th><th>{t('Reorder point')}</th><th>{t('Suggested qty')}</th><th>{t('Actions')}</th></tr>
                        </thead>
                        <tbody>
                            {data.items.map((item) => (
                                <tr key={item.id}>
                                    <td>{item.product_name}<div className="text-muted">{item.product_sku}</div></td>
                                    <td>{item.location_name}</td>
                                    <td><span className={`badge ${item.is_low_stock ? 'badge-warning' : 'badge-success'}`}>{item.quantity}</span></td>
                                    <td>
                                        <input
                                            aria-label={`Reorder point for ${item.product_name}`}
                                            type="number"
                                            min="0"
                                            className="input"
                                            style={{ width: 96 }}
                                            value={reorder[item.id]?.level ?? item.reorder_level}
                                            onChange={(event) => setReorder({
                                                ...reorder,
                                                [item.id]: {
                                                    ...reorder[item.id],
                                                    level: event.target.value,
                                                },
                                            })}
                                        />
                                    </td>
                                    <td>
                                        <input
                                            aria-label={`Reorder quantity for ${item.product_name}`}
                                            type="number"
                                            min="1"
                                            className="input"
                                            style={{ width: 96 }}
                                            value={reorder[item.id]?.quantity ?? item.reorder_quantity}
                                            onChange={(event) => setReorder({
                                                ...reorder,
                                                [item.id]: {
                                                    ...reorder[item.id],
                                                    quantity: event.target.value,
                                                },
                                            })}
                                        />
                                    </td>
                                    <td>
                                        <div className="flex gap-sm">
                                            <button
                                                className="btn btn-secondary"
                                                disabled={updateMutation.isPending}
                                                onClick={() => updateMutation.mutate({
                                                    id: item.id,
                                                    data: {
                                                        reorder_level: Number(reorder[item.id]?.level ?? item.reorder_level),
                                                        reorder_quantity: Number(reorder[item.id]?.quantity ?? item.reorder_quantity),
                                                    },
                                                })}
                                            >{t('Save levels')}</button>
                                            <button
                                                className="btn btn-primary"
                                                disabled={receiveMutation.isPending}
                                                onClick={() => receiveMutation.mutate({
                                                    product_id: item.product_id,
                                                    location_id: item.location_id,
                                                    type: 'stock_in',
                                                    quantity: Number(reorder[item.id]?.quantity ?? item.reorder_quantity),
                                                    reference: 'Replenishment',
                                                    notes: 'Received from replenishment list',
                                                })}
                                            ><PackagePlus size={16} /> {t('Receive')}</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div className="form-actions">
                        <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>{t('Previous')}</button>
                        <span className="text-muted">{t('Page')} {data.page}</span>
                        <button className="btn btn-secondary" disabled={page * data.size >= data.total} onClick={() => setPage(page + 1)}>{t('Next')}</button>
                    </div>
                    </>
                ) : (
                    <div className="text-center text-muted" style={{ padding: 'var(--space-xl)' }}>
                        <AlertTriangle size={20} /> {t('No inventory records yet.')}
                    </div>
                )}
            </div>
        </div>
    );
}
