import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { signJwt } from './jwt_func.js';
import process from 'node:process';

const direcName = path.dirname(fileURLToPath(import.meta.url));

export async function buildApp(options = {}) {
    const app = Fastify(options);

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

    return app;
}