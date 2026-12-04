import React from 'react';

export default function DataTable({ label, columns, rows }) {
    return (
        <div className="management-table-wrap" role="region" aria-label={label + ' table'} tabIndex={0}>
            <table>
                <thead>
                    <tr>{columns.map(column => <th key={column.key} scope="col">{column.label}</th>)}</tr>
                </thead>
                <tbody>
                    {rows.map(row => (
                        <tr key={row.id}>
                            {columns.map(column => (
                                <td key={column.key}>
                                    {column.render ? column.render(row) : (row[column.key] || row[column.key] === 0 ? row[column.key] : '—')}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
