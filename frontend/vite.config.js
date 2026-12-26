import { resolve } from 'node:path';
import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite';

// Follow the local Laravel port when another project uses port 8000.
const { SERVER_PORT = '8000' } = loadEnv('development', '../backend', 'SERVER_PORT');
const backend = 'http://127.0.0.1:' + SERVER_PORT;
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
        fs: { allow: [searchForWorkspaceRoot(import.meta.dirname), resolve(import.meta.dirname, '../backend/public/assets')] },
        proxy,
    },
    preview: { proxy },
});
