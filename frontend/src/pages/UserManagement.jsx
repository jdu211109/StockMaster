import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { usePreferences } from '../services/preferences';

const emptyUser = { email: '', full_name: '', password: '', role: 'staff' };

export default function UserManagement() {
    const { t } = usePreferences();
    const [form, setForm] = useState(emptyUser);
    const [isOpen, setIsOpen] = useState(false);
    const queryClient = useQueryClient();
    const { data, isLoading, error } = useQuery({
        queryKey: ['users'],
        queryFn: inventoryService.getUsers,
    });
    const createMutation = useMutation({
        mutationFn: inventoryService.createUser,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            setIsOpen(false);
            setForm(emptyUser);
        },
    });
    const updateMutation = useMutation({
        mutationFn: ({ id, data: update }) => inventoryService.updateUser(id, update),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    });
    const mutationError = createMutation.error || updateMutation.error;

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1 className="page-title">{t('Users & Roles')}</h1>
                <button className="btn btn-primary" onClick={() => { createMutation.reset(); setIsOpen(true); }}>
                    <Plus size={18} /> {t('Add user')}
                </button>
            </div>
            {(error || mutationError) && (
                <p role="alert" style={{ color: 'var(--color-danger)' }}>
                    {(mutationError || error).response?.data?.detail || (mutationError || error).message}
                </p>
            )}
            <div className="card">
                {isLoading ? <p className="text-muted">Loading...</p> : (
                    <table className="table">
                        <thead><tr><th>{t('Name')}</th><th>{t('Email')}</th><th>{t('Role')}</th><th>{t('Status')}</th></tr></thead>
                        <tbody>
                            {data?.items?.map((user) => (
                                <tr key={user.id}>
                                    <td>{user.full_name}</td>
                                    <td>{user.email}</td>
                                    <td>
                                        <select
                                            className="input"
                                            value={user.role}
                                            disabled={updateMutation.isPending}
                                            onChange={(event) => updateMutation.mutate({ id: user.id, data: { role: event.target.value } })}
                                        >
                                            <option value="admin">{t('Admin')}</option>
                                            <option value="manager">{t('Manager')}</option>
                                            <option value="staff">{t('Staff')}</option>
                                        </select>
                                    </td>
                                    <td>
                                        <button
                                            className={`btn ${user.is_active ? 'btn-secondary' : 'btn-danger'}`}
                                            disabled={updateMutation.isPending}
                                            onClick={() => updateMutation.mutate({ id: user.id, data: { is_active: !user.is_active } })}
                                        >{user.is_active ? t('Active') : t('Disabled')}</button>
                                    </td>
                                </tr>
                            ))}
                            {!data?.items?.length && <tr><td colSpan={4} className="text-center text-muted">{t('No users found')}</td></tr>}
                        </tbody>
                    </table>
                )}
            </div>
            {isOpen && (
                <div className="modal-overlay" onClick={() => setIsOpen(false)}>
                    <div className="modal slide-up" onClick={(event) => event.stopPropagation()}>
                        <div className="modal-header"><h2 className="modal-title">{t('Add user')}</h2></div>
                        <form onSubmit={(event) => { event.preventDefault(); createMutation.mutate(form); }}>
                            <div className="form-group">
                                <label className="form-label">{t('Full name')}</label>
                                <input className="input" minLength={2} required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Email')}</label>
                                <input className="input" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Temporary password')}</label>
                                <input className="input" type="password" minLength={8} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{t('Role')}</label>
                                <select className="input" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                                    <option value="staff">{t('Staff')}</option><option value="manager">{t('Manager')}</option><option value="admin">{t('Admin')}</option>
                                </select>
                            </div>
                            {createMutation.error && <p role="alert" style={{ color: 'var(--color-danger)' }}>{createMutation.error.response?.data?.detail || createMutation.error.message}</p>}
                            <div className="form-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setIsOpen(false)}>{t('Cancel')}</button>
                                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>{t('Create')}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
