export const deliveryFee = 3;

export function cartRows(products, items) {
    const rows = items.map(item => {
        const product = products.find(product => String(product.id) === String(item.id));
        return { ...item, product, available: Boolean(product && product.stock >= item.quantity) };
    });
    const subtotal = rows.reduce((total, { product, quantity }) =>
        total + (product ? Math.min(quantity, Number(product.stock)) * Number(product.price) : 0), 0);

    return { rows, subtotal, canCheckout: rows.length > 0 && rows.every(row => row.available) };
}
