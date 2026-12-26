import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

// Runs the functions in api/ during development, the same files Vercel runs when deployed.
const localApi = () => ({
  name: 'local-api',
  configureServer(server) {
    Object.assign(process.env, { SARVAM_LIMIT: '5000' }, loadEnv(server.config.mode, process.cwd(), 'SARVAM_'));
    server.middlewares.use('/api', async (req, res, next) => {
      const asked = req.url.split('?')[0].slice(1), name = asked === 'news' ? 'agent' : asked; // as vercel.json does
      if (!['GET', 'POST'].includes(req.method) || !/^[a-z]+$/.test(name)) return next();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const handler = (await server.ssrLoadModule(`/api/${name}.js`))[req.method];
      if (!handler) return next();
      const out = await handler(new Request(`http://local${req.originalUrl}`, { method: req.method, headers: req.headers, ...(req.method === 'POST' && { body: Buffer.concat(chunks) }) }));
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
