import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { signJwt, verifyJwt } from './jwt_func.js';
import process from 'node:process';


const direcName = path.dirname(fileURLToPath(import.meta.url));

export async function buildApp(options = {}) {
    const app = Fastify(options);

    app.addHook('onRequest', async (request, reply) => {
        const path = request.url.split('?')[0];
        if (!path.startsWith('/api/'))
            return;

        const [scheme, token] = (request.headers.authorization ?? '').split(' ');
        if (scheme !== 'Caller' || !token) {
            return reply.code(401).send({ error: 'Missing or invalid authorization header' });
        }

        try {
            request.user = verifyJwt(token, process.env.JWT_SECRET);
        } catch (err) {
            return reply.code(401).send({ error: err.message });
        }
    });

    await app.register(fastifyStatic, {
        root: path.join(direcName, 'public'),
    });

    app.post('/auth', async (request, reply) => {
        const { login, password } = request.body ?? {};

        if (!login || !password ||
            login !== process.env.AUTH_LOGIN ||
            password !== process.env.AUTH_PASSWORD) {
            return reply.code(401).send({ error: "You have invalid credentials" });
        }

        return { token: signJwt(login, process.env.JWT_SECRET) };
    });

    app.get('/api/products', async (request, reply) => {
        const query  = new URLSearchParams(request.query).toString();
        try {
            const res = await fetch(`${process.env.EXTERNAL_API_URL}/api/products?${query}`);
            if (!res.ok) throw new Error(`External API has returned ${res.status}`);
            return await res.json();
        } catch {
            return reply.code(502).send({ error: 'External API is not reachable' });
        }
    });
    return app;
}