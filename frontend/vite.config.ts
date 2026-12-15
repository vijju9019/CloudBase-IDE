import { defineConfig, createLogger } from 'vite';
import react from '@vitejs/plugin-react';

const logger = createLogger();
const originalLoggerError = logger.error.bind(logger);
let lastBackendDownLog = 0;

logger.error = (msg, options) => {
  if (
    typeof msg === 'string' &&
    (msg.includes('http proxy error') ||
      msg.includes('ws proxy error') ||
      msg.includes('ws proxy socket error'))
  ) {
    const errCode = (options?.error as NodeJS.ErrnoException | undefined)?.code;
    if (errCode === 'ECONNABORTED' || errCode === 'ECONNRESET' || errCode === 'EPIPE') {
      return;
    }
    if (errCode === 'ECONNREFUSED') {
      const now = Date.now();
      if (now - lastBackendDownLog > 10000) {
        lastBackendDownLog = now;
        logger.warn('Backend not reachable on 127.0.0.1:3000 yet — waiting for backend startup...');
      }
      return;
    }
  }
  originalLoggerError(msg, options);
};

export default defineConfig({
  customLogger: logger,
  plugins: [react()],
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res) => {
            if (res && 'writeHead' in res && !res.headersSent && !res.writableEnded) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Backend server unavailable on port 3000' }));
            }
          });
        }
      },
      '/socket.io': {
        target: 'http://127.0.0.1:3000',
        ws: true,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', () => {
            // Suppress transient ECONNRESET / ECONNREFUSED logs during backend restarts
          });
          proxy.on('proxyReqWs', (_proxyReq, _req, socket) => {
            socket.on('error', () => {
              // Prevent unhandled socket errors when upstream closes
            });
          });
        }
      }
    }
  }
});
