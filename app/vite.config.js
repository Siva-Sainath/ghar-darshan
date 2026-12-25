import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

// Runs the functions in api/ during development, the same files Vercel runs when deployed.
const localApi = () => ({
  name: 'local-api',
  configureServer(server) {
    Object.assign(process.env, { SARVAM_LIMIT: '5000' }, loadEnv(server.config.mode, process.cwd(), 'SARVAM_'));
    server.middlewares.use('/api', async (req, res, next) => {
      const name = req.url.split('?')[0].slice(1);
      if (req.method !== 'POST' || !/^[a-z]+$/.test(name)) return next();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const { POST } = await server.ssrLoadModule(`/api/${name}.js`);
      const out = await POST(new Request(`http://local/api/${name}`, { method: 'POST', headers: req.headers, body: Buffer.concat(chunks) }));
      res.statusCode = out.status;
      out.headers.forEach((v, k) => res.setHeader(k, v));
      res.end(Buffer.from(await out.arrayBuffer()));
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwind(), localApi()],
  server: { port: 5180, strictPort: true },
});
