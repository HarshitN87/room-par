import { defineConfig } from 'vite'

export default defineConfig({
    root: '.',
    publicDir: 'static',
    server: {
        host: true,
        open: false
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        sourcemap: false
    }
})
