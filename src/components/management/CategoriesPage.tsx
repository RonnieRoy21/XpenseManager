import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import {
    createCategory,
    deleteCategory,
    getManagementCategories,
    updateCategory,
    type EditCategoryInput,
    type NewCategoryInput,
} from '../../services/categoryService';
import type { ManagementCategory } from '../../models/category';
import './management.css';

type Props = { config: ApiConfig; userId: string };
type CategoryFormState = NewCategoryInput & { category_type: string };

const EMPTY_FORM: CategoryFormState = {
    category_name: '',
    category_color: '#64748b',
    category_icon: '',
    category_type: '',
};

function errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

export function CategoriesPage({ config, userId }: Props) {
    const currentUserId = userId.trim();
    const [categories, setCategories] = useState<ManagementCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [actionError, setActionError] = useState('');
    const [notice, setNotice] = useState('');
    const [editing, setEditing] = useState<ManagementCategory | null>(null);
    const [deleting, setDeleting] = useState<ManagementCategory | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);

    function canManageCategory(category: ManagementCategory): boolean {
        return currentUserId !== '' && category.user_id === currentUserId;
    }

    const loadCategories = useCallback(async () => {
        if (!config.token.trim()) {
            setCategories([]);
            setLoadError('An API token is required to load categories.');
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            setCategories(await getManagementCategories(config));
            setLoadError('');
        } catch (error) {
            setLoadError(errorMessage(error, 'Unable to load categories.'));
        } finally {
            setLoading(false);
        }
    }, [config]);

    useEffect(() => {
        void Promise.resolve().then(loadCategories);
    }, [loadCategories]);

    function startCreate() {
        setEditing(null);
        setForm(EMPTY_FORM);
        setFormOpen(true);
        setActionError('');
        setNotice('');
    }

    function startEdit(category: ManagementCategory) {
        if (!canManageCategory(category)) {
            setActionError('You can only edit categories you created.');
            return;
        }
        setEditing(category);
        setFormOpen(true);
        setForm({
            category_name: category.category_name,
            category_color: category.category_color,
            category_icon: category.category_icon,
            category_type: category.category_type ?? '',
        });
        setActionError('');
        setNotice('');
    }

    async function saveCategory(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setActionError('');
        if (!config.token.trim()) {
            setActionError('An API token is required to save categories.');
            return;
        }
        if (editing && !canManageCategory(editing)) {
            setActionError('You can only edit categories you created.');
            return;
        }
        if (!editing && !userId.trim()) {
            setActionError('A user ID is required to create a category.');
            return;
        }

        const values = {
            category_name: form.category_name.trim(),
            category_color: form.category_color.trim(),
            category_icon: form.category_icon.trim(),
        };
        if (!values.category_name || !values.category_color || !values.category_icon) {
            setActionError('Enter a category name, color, and icon.');
            return;
        }

        setSaving(true);
        try {
            if (editing) {
                const input: EditCategoryInput = {
                    ...values,
                    category_type: form.category_type.trim(),
                };
                if (!input.category_type) {
                    setActionError('Enter a category type to update this category.');
                    return;
                }
                await updateCategory(config, editing.id, input);
            } else {
                await createCategory(config, userId, values);
            }
            setEditing(null);
            setFormOpen(false);
            setForm(EMPTY_FORM);
            setNotice(editing ? 'Category updated.' : 'Category created.');
            await loadCategories();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to save this category.'));
        } finally {
            setSaving(false);
        }
    }

    async function removeCategory() {
        if (!deleting) return;
        if (!canManageCategory(deleting)) {
            setDeleting(null);
            setActionError('You can only delete categories you created.');
            return;
        }
        setActionError('');
        setSaving(true);
        try {
            setNotice(await deleteCategory(config, deleting.id));
            setDeleting(null);
            await loadCategories();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to delete this category.'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <main className="management-page">
            <header className="management-header">
                <div>
                    <p className="management-eyebrow">Manage your spending</p>
                    <h1>Categories</h1>
                    <p className="management-description">
                        Organize expenses with categories that are easy to recognize.
                    </p>
                </div>
                <button className="management-button management-button--primary" type="button" onClick={startCreate}>
                    Add category
                </button>
            </header>

            {loadError && (
                <div className="management-alert" role="alert">
                    <span>{loadError}</span>
                    <button className="management-button" type="button" onClick={() => void loadCategories()}>
                        Retry
                    </button>
                </div>
            )}
            {actionError && <p className="management-alert" role="alert">{actionError}</p>}
            {notice && <p className="management-notice" role="status">{notice}</p>}

            {formOpen && (
                <section className="management-panel" aria-labelledby="category-form-title">
                    <h2 id="category-form-title">{editing ? 'Edit category' : 'New category'}</h2>
                    <form className="management-form" onSubmit={(event) => void saveCategory(event)}>
                        <label>
                            Category name
                            <input
                                autoFocus
                                required
                                value={form.category_name}
                                onChange={(event) => setForm({ ...form, category_name: event.target.value })}
                            />
                        </label>
                        <label>
                            Icon or symbol
                            <input
                                required
                                value={form.category_icon}
                                onChange={(event) => setForm({ ...form, category_icon: event.target.value })}
                                placeholder="For example, a short symbol"
                            />
                        </label>
                        <label>
                            Color
                            <span className="management-color-field">
                                <input
                                    aria-label="Category color"
                                    type="color"
                                    value={/^#[0-9a-f]{6}$/i.test(form.category_color) ? form.category_color : '#64748b'}
                                    onChange={(event) => setForm({ ...form, category_color: event.target.value })}
                                />
                                <span>{form.category_color}</span>
                            </span>
                        </label>
                        {editing && (
                            <label>
                                Category type
                                <input
                                    required
                                    value={form.category_type}
                                    onChange={(event) => setForm({ ...form, category_type: event.target.value })}
                                    placeholder="Enter the category type"
                                />
                            </label>
                        )}
                        <div className="management-form-actions">
                            <button className="management-button management-button--primary" type="submit" disabled={saving}>
                                {saving ? 'Saving…' : editing ? 'Save changes' : 'Create category'}
                            </button>
                            <button className="management-button" type="button" onClick={() => { setFormOpen(false); setEditing(null); setActionError(''); }} disabled={saving}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {loading ? (
                <p className="management-muted" role="status">Loading categories…</p>
            ) : categories.length === 0 && !loadError ? (
                <section className="management-empty">
                    <h2>No categories yet</h2>
                    <p>Create a category to start organizing your expenses.</p>
                </section>
            ) : (
                <ul className="management-card-grid">
                    {categories.map((category) => (
                        <li className="management-card" key={String(category.id)}>
                            <span
                                className="category-swatch"
                                style={{ backgroundColor: category.category_color }}
                                aria-hidden="true"
                            >
                                {category.category_icon}
                            </span>
                            <div className="management-card-copy">
                                <h2>{category.category_name}</h2>
                                {category.category_type && <p>{category.category_type}</p>}
                            </div>
                            <div className="management-card-actions">
                                {canManageCategory(category) ? (
                                    <>
                                        <button className="management-button" type="button" onClick={() => startEdit(category)}>
                                            Edit
                                        </button>
                                        <button
                                            className="management-button management-button--danger"
                                            type="button"
                                            onClick={() => { setDeleting(category); setActionError(''); }}
                                        >
                                            Delete
                                        </button>
                                    </>
                                ) : (
                                    <span className="management-muted">
                                        {category.user_id === null ? 'Default category' : 'Not owned by you'}
                                    </span>
                                )}
                            </div>
                            {deleting?.id === category.id && (
                                <div className="management-confirm" role="group" aria-label={`Confirm deleting ${category.category_name}`}>
                                    <span>Delete this category?</span>
                                    <button className="management-button management-button--danger" type="button" onClick={() => void removeCategory()} disabled={saving}>
                                        {saving ? 'Deleting…' : 'Confirm delete'}
                                    </button>
                                    <button className="management-button" type="button" onClick={() => setDeleting(null)} disabled={saving}>
                                        Keep
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}

export default CategoriesPage;
