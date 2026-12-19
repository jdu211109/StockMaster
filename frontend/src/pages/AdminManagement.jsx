import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { usePreferences } from '../services/preferences';

const entities = {
    categories: {
        title: 'Categories',
        singular: 'Category',
        addLabel: 'Add Category',
        editLabel: 'Edit Category',
        columns: [{ key: 'name', label: 'Name' }, { key: 'description', label: 'Description' }],
        fields: [{ key: 'name', label: 'Name', required: true }, { key: 'description', label: 'Description', type: 'textarea' }],
        list: inventoryService.getCategories,
        create: inventoryService.createCategory,
        update: inventoryService.updateCategory,
        remove: inventoryService.deleteCategory,
    },
    suppliers: {
        title: 'Suppliers',
        singular: 'Supplier',
        addLabel: 'Add Supplier',
        editLabel: 'Edit Supplier',
        columns: [{ key: 'name', label: 'Name' }, { key: 'contact_person', label: 'Contact' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }],
        fields: [
            { key: 'name', label: 'Name', required: true },
            { key: 'contact_person', label: 'Contact person' },
            { key: 'email', label: 'Email', type: 'email' },
            { key: 'phone', label: 'Phone' },
            { key: 'address', label: 'Address', type: 'textarea' },
            { key: 'notes', label: 'Notes', type: 'textarea' },
        ],
        list: inventoryService.getSuppliers,
        create: inventoryService.createSupplier,
        update: inventoryService.updateSupplier,
        remove: inventoryService.deleteSupplier,
    },
    locations: {
        title: 'Locations',
        singular: 'Location',
        addLabel: 'Add Location',
        editLabel: 'Edit Location',
        columns: [{ key: 'name', label: 'Name' }, { key: 'type', label: 'Type' }, { key: 'address', label: 'Address' }, { key: 'total_items', label: 'Items' }],
        fields: [
            { key: 'name', label: 'Name', required: true },
            { key: 'type', label: 'Type', type: 'select', options: [{ value: 'warehouse', label: 'Warehouse' }, { value: 'store', label: 'Store' }] },
            { key: 'address', label: 'Address', type: 'textarea' },
            { key: 'phone', label: 'Phone' },
        ],
        list: inventoryService.getLocations,
        create: inventoryService.createLocation,
        update: inventoryService.updateLocation,
        remove: inventoryService.deleteLocation,
    },
};

const blankForm = (entity) => Object.fromEntries(entities[entity].fields.map(({ key, type, options }) => [
    key,
    type === 'select' ? options[0].value : '',
]));

export default function AdminManagement() {
    const { t } = usePreferences();
    const [entity, setEntity] = useState('categories');
    const [editing, setEditing] = useState(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [form, setForm] = useState(blankForm('categories'));
    const queryClient = useQueryClient();
    const config = entities[entity];

    const { data, isLoading, error } = useQuery({
        queryKey: ['adminEntities', entity],
        queryFn: config.list,
    });

    const saveMutation = useMutation({
        mutationFn: () => editing
            ? config.update(editing.id, form)
            : config.create(form),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['adminEntities', entity] });
            setEditing(null);
            setIsFormOpen(false);
        },
    });

    const deleteMutation = useMutation({
        mutationFn: config.remove,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminEntities', entity] }),
    });

    const openForm = (item = null) => {
        setEditing(item);
        setIsFormOpen(true);
        setForm(item
            ? Object.fromEntries(config.fields.map(({ key }) => [key, item[key] ?? '']))
            : blankForm(entity));
        saveMutation.reset();
    };

    const closeForm = () => {
        setIsFormOpen(false);
        setEditing(null);
        saveMutation.reset();
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value === '' ? null : value]));
        saveMutation.mutate(payload);
    };

    const items = data?.items ?? [];
    const mutationError = saveMutation.error || deleteMutation.error;

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1 className="page-title">{t('Locations, Categories & Suppliers')}</h1>
                <button className="btn btn-primary" onClick={() => openForm()}>
                    <Plus size={18} /> {t(config.addLabel)}
                </button>
            </div>

            <div className="flex gap-sm" style={{ marginBottom: 'var(--space-lg)' }}>
                {Object.entries(entities).map(([key, value]) => (
                    <button
                        key={key}
                        className={`btn ${entity === key ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => { setEntity(key); setEditing(null); }}
                    >
                        {t(value.title)}
                    </button>
                ))}
            </div>

            {mutationError && (
                <div className="card" role="alert" style={{ color: 'var(--color-danger)', marginBottom: 'var(--space-lg)' }}>
                    {mutationError.response?.data?.detail || mutationError.message}
                </div>
            )}

            <div className="card">
                {isLoading ? <p className="text-muted">Loading...</p> : error ? (
                    <p role="alert" style={{ color: 'var(--color-danger)' }}>
                        {error.response?.data?.detail || error.message}
                    </p>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>{config.columns.map((column) => <th key={column.key}>{t(column.label)}</th>)}<th>{t('Actions')}</th></tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.id}>
                                    {config.columns.map((column) => <td key={column.key}>{item[column.key] ?? '-'}</td>)}
                                    <td>
                                        <div className="flex gap-sm">
                                            <button className="btn btn-secondary" title="Edit" onClick={() => openForm(item)}><Edit size={16} /></button>
                                            <button
                                                className="btn btn-danger"
                                                title="Delete"
                                                disabled={deleteMutation.isPending}
                                                onClick={() => {
                                                    if (window.confirm(t('Delete confirmation').replace('{name}', item.name))) deleteMutation.mutate(item.id);
                                                }}
                                            ><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {!items.length && <tr><td colSpan={config.columns.length + 1} className="text-center text-muted">{t('No records yet')}</td></tr>}
                        </tbody>
                    </table>
                )}
            </div>

            {isFormOpen && (
                <div className="modal-overlay" onClick={closeForm}>
                    <div className="modal slide-up" onClick={(event) => event.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{editing ? t(config.editLabel) : t(config.addLabel)}</h2>
                            <button className="btn btn-secondary" onClick={closeForm}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            {config.fields.map((field) => (
                                <div className="form-group" key={field.key}>
                                    <label className="form-label">{t(field.label)}</label>
                                    {field.type === 'textarea' ? (
                                        <textarea
                                            className="input"
                                            rows={3}
                                            value={form[field.key] ?? ''}
                                            onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                                        />
                                    ) : field.type === 'select' ? (
                                        <select className="input" value={form[field.key]} onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}>
                                            {field.options.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
                                        </select>
                                    ) : (
                                        <input
                                            className="input"
                                            type={field.type || 'text'}
                                            required={field.required}
                                            value={form[field.key] ?? ''}
                                            onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                                        />
                                    )}
                                </div>
                            ))}
                            <div className="form-actions">
                                <button type="button" className="btn btn-secondary" onClick={closeForm}>{t('Cancel')}</button>
                                <button type="submit" className="btn btn-primary" disabled={saveMutation.isPending}>
                                    {saveMutation.isPending ? t('Saving...') : t('Save')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
