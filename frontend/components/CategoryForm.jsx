import React from 'react';
import ResourceDialog from './ResourceDialog.jsx';

export default function CategoryForm({ action, onClose, onSaved }) {
    const category = action.category;
    return <ResourceDialog resource="categories" singular="category" action={{ mode: action.mode, record: category }} onClose={onClose} onSaved={onSaved}>
                    <label>Name<input name="name" required maxLength={255} defaultValue={category?.name} /></label>
                    <label>URL slug<input name="slug" maxLength={255} defaultValue={category?.slug}
                        placeholder={category ? 'Leave blank to keep the current slug' : 'Leave blank to generate from the name'} /></label>
                    <label>Description<textarea name="description" maxLength={5000} defaultValue={category?.description ?? ''} /></label>
                    <label>Status<select name="is_active" defaultValue={category?.is_active === false ? '0' : '1'}>
                        <option value="1">Active</option><option value="0">Hidden</option>
                    </select></label>
    </ResourceDialog>;
}
