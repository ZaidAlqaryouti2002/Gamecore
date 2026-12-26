import NumberInput from './NumberInput.jsx';
import AdminRecordPicker from './AdminRecordPicker.jsx';
import React, { useState } from 'react';
import tables from '../admin-tables.json';

const fields = tables.orders[5];
const fieldsWithLimits = { recipient_name: 255, phone: 30, city: 255, shipping_address: 2000, notes: 5000, tracking_number: 100 };

export function prepareOrder(values, mode) {
    if (mode !== 'add') return values;
    const items = [];
    const fields = {};
    for (const [name, value] of Object.entries(values)) {
        if (name.startsWith('product_')) {
            if (!value) throw new Error('Choose a product for every order item.');
            items.push({ product_id: value, quantity: values['quantity_' + name.slice(8)] });
        } else if (!name.startsWith('quantity_')) {
            fields[name] = value;
        }
    }
    return { ...fields, items };
}

export function OrderItems({ items }) {
    return <ul>{items.map(item => <li key={item.id}>
        {item.product_name} × {item.quantity} · {Number(item.unit_price).toFixed(2)} JOD each
    </li>)}</ul>;
}

export default function OrderFields({ order, lookups }) {
    const [lines, setLines] = useState([0]);
    const [nextLine, setNextLine] = useState(1);
    return <>
        {fields.map(([name, label, type, mode]) => {
            if ((mode === 'create' && order) || (mode === 'edit' && !order)) return null;
            const value = order?.[name] ?? (name === 'shipping_fee' ? 0 : name === 'payment_method' ? 'cod' : '');
            const stripePayment = order?.auction_id || order?.payment_method === 'stripe';
            if ((stripePayment && ['payment_method', 'payment_status'].includes(name))
                || (name === 'status' && order?.status === 'awaiting_payment')) {
                return <label key={name}>{label}<input name={name} value={value} readOnly /></label>;
            }
            const choices = name === 'status' && order ? order.status_options ?? [value] : type;
            const options = type === 'users' ? lookups.users.map(user => [user.id, user.name])
                : Array.isArray(choices) ? choices.map(option => [option, option]) : null;

            return <label key={name}>{label}
                {options ? <select name={name} defaultValue={value} required>
                    {type === 'users' && <option value="">Choose customer</option>}
                    {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                </select> : type?.endsWith('textarea') ? <textarea name={name} required={type === 'textarea'}
                    defaultValue={value} maxLength={fieldsWithLimits[name]} />
                    : <NumberInput name={name} type={type === 'money' ? 'number' : 'text'} defaultValue={value} required={type !== 'optional'}
                        maxLength={fieldsWithLimits[name]} min={type === 'money' ? 0 : undefined}
                        max={type === 'money' ? 99999999.99 : undefined} step={type === 'money' ? '.01' : undefined} />}
            </label>;
        })}
        <fieldset className="management-items">
            <legend>Order items</legend>
            {order ? <OrderItems items={order.items} /> : <>
                {lines.map((line, index) => <div key={line} className="management-line">
                    <AdminRecordPicker label="Product" name={'product_' + line} endpoint="lookups/order-products" detailKey="sku"
                        placeholder="Search by product name or SKU…" emptyMessage="No products available for ordering." />
                    <label>Quantity<NumberInput name={'quantity_' + line} type="number" min="1" max="10000" defaultValue="1" required /></label>
                    <button type="button" aria-label={'Remove item ' + (index + 1)} disabled={lines.length === 1}
                        onClick={() => setLines(lines.filter(key => key !== line))}><i className="bi bi-x-lg" aria-hidden="true" /></button>
                </div>)}
                <button type="button" disabled={lines.length >= 30} onClick={() => {
                    setLines([...lines, nextLine]);
                    setNextLine(nextLine + 1);
                }}>Add item</button>
            </>}
        </fieldset>
    </>;
}
