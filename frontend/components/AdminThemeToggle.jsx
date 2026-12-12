import React, { useLayoutEffect, useRef } from 'react';
import { bindAdminTheme } from '../../backend/public/js/admin-theme.js';

export default function AdminThemeToggle() {
    const button = useRef(null);
    useLayoutEffect(() => bindAdminTheme(button.current), []);

    return <button ref={button} type="button" className="admin-theme-toggle" aria-label="Light mode" aria-pressed="false">
        <i className="bi bi-sun" aria-hidden="true" /><i className="bi bi-moon-stars" aria-hidden="true" />
    </button>;
}
