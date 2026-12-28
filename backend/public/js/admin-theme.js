export function saveTheme(light) {
    const theme = light ? 'light' : 'dark';
    document.documentElement.dataset.adminTheme = theme;
    try {
        // Share the choice across the storefront and admin ports.
        document.cookie = 'gamecore_theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Lax';
        localStorage.setItem('gamecore.theme', theme);
    } catch {
        // The theme still works for the current page.
    }
}

export function watchTheme(update) {
    function sync() {
        let theme;
        try {
            theme = document.cookie.match(/(?:^|; )gamecore_theme=(light|dark)(?:;|$)/)?.[1]
                ?? localStorage.getItem('gamecore.theme');
        } catch {
            return;
        }
        if (!theme) return;
        document.documentElement.dataset.adminTheme = theme;
        update(theme === 'light');
    }

    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    window.addEventListener('pageshow', sync);
    return () => {
        window.removeEventListener('storage', sync);
        window.removeEventListener('focus', sync);
        window.removeEventListener('pageshow', sync);
    };
}

export function bindAdminTheme(button) {
    let light = document.documentElement.dataset.adminTheme !== 'dark';

    function render() {
        document.documentElement.dataset.adminTheme = light ? 'light' : 'dark';
        button.setAttribute('aria-pressed', String(light));
        button.title = light ? 'Switch to dark mode' : 'Switch to light mode';
    }

    function toggle() {
        light = !light;
        saveTheme(light);
        render();
    }

    render();
    button.addEventListener('click', toggle);
    const stopWatching = watchTheme(value => {
        light = value;
        render();
    });
    return () => {
        stopWatching();
        button.removeEventListener('click', toggle);
    };
}

const serverToggle = document.querySelector('[data-admin-theme-toggle]');
if (serverToggle) bindAdminTheme(serverToggle);
