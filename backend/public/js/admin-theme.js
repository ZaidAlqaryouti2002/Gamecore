const storageKey = 'gamecore.admin.theme';

export function bindAdminTheme(button) {
    let light = false;
    try {
        light = window.localStorage.getItem(storageKey) === 'light';
    } catch {
        // Keep the default theme when browser storage is unavailable.
    }

    function render() {
        document.documentElement.dataset.adminTheme = light ? 'light' : 'dark';
        button.setAttribute('aria-pressed', String(light));
        button.title = light ? 'Switch to dark mode' : 'Switch to light mode';
    }

    function toggle() {
        light = !light;
        render();
        try {
            window.localStorage.setItem(storageKey, light ? 'light' : 'dark');
        } catch {
            // The theme still works for the current page.
        }
    }

    render();
    button.addEventListener('click', toggle);
    return () => button.removeEventListener('click', toggle);
}

const serverToggle = document.querySelector('[data-admin-theme-toggle]');
if (serverToggle) bindAdminTheme(serverToggle);
