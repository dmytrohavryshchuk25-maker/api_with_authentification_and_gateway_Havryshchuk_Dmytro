import crypto from 'node:crypto';
import { Buffer } from 'node:buffer';

const linkbase64 = (str) => Buffer.from(str).toString('base64url');

export function signJwt(myLogin, cypher, { ttlSeconds = 900, now = Date.now() } = {}) {
    const iat = Math.floor(now / 1000);
    const header = { alg: 'HS256', typ: 'JWT' };
    const expireTime = ttlSeconds + iat;
    const payload = { myLogin, iat, exp: expireTime };

    const stringtif = [header, payload].map((obj) => linkbase64(JSON.stringify(obj)));
    const data = stringtif.join('.');

    const signature = crypto.createHmac('sha256', cypher).update(data).digest('base64url');

    return `${data}.${signature}`;
}

export function verifyJwt(token, secret, { now = Date.now() } = {}) {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Incorrect token format');
    const [head, payl, sign] = parts;

    const expected = crypto.createHmac('sha256', secret).update(`${head}.${payl}`).digest();
    const actual = Buffer.from(sign, 'base64url');
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
        throw new Error('Invalid signature. Try again.');
    }

    let header, payload;
    try {
        header = JSON.parse(Buffer.from(head, 'base64url').toString());
        payload = JSON.parse(Buffer.from(payl, 'base64url').toString());
    } catch {
        throw new Error('Incorrect token format');
    }
    if (header.alg !== 'HS256') throw new Error('Unsupported cypher algorithm');

    if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(now / 1000)) {
        throw new Error('This token expired');
    }

    return payload;
}