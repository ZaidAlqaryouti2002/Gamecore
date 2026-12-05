import { defineConfig } from 'vite';

const backend = 'http://127.0.0.1:8000';
const proxy = {
    '/api': backend,
    '^/shop-auth/(login|register|logout)(?:\\?|$)': {
        target: backend,
        rewrite: path => path.replace(/^\/shop-auth/, ''),
        configure(server) {
            server.on('proxyRes', response => {
                response.headers['x-gamecore-auth-proxy'] = '1';
            });
        },
    },
};

export default defineConfig({
    server: {
        host: '127.0.0.1',
        strictPort: true,
        proxy,
    },
    preview: { proxy },
});
