<meta name="color-scheme" content="light dark">
<script>
    let theme = 'light';
    try {
        const saved = document.cookie.match(/(?:^|; )gamecore_theme=(light|dark)(?:;|$)/)?.[1]
            ?? localStorage.getItem('gamecore.theme') ?? localStorage.getItem('gamecore.store.theme');
        if (saved === 'dark') theme = 'dark';
    } catch {
        // Keep the light theme if storage is blocked.
    }
    document.documentElement.dataset.adminTheme = theme;
</script>
<style>
    html { color-scheme: light; background: #f3f5fa; }
    html[data-admin-theme="dark"] { color-scheme: dark; background: #302e40; }
</style>
