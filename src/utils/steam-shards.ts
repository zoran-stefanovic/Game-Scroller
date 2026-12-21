import { promises as fs } from 'node:fs';
import * as path from 'node:path';

export interface SteamMetadata { appId: number; type: string; iconPath: string | null }

// Steam v42 shards use an 80-byte index per app, a shared key dictionary
// and a 20-byte digest before each binary KeyValues record.
export function parseShard(b: Buffer, wanted: Set<number>): SteamMetadata[] {
    const u = (at: number) => b.readUInt32LE(at);
    const count = u(16), keysAt = 44 + u(20), dataAt = keysAt + u(28) + 20;
    if (u(0) !== 0x0756442a || count * 80 !== u(20) || dataAt - 20 + u(32) > b.length ||
        u(24) > 100000 || u(28) > 4194304) throw Error('Invalid Steam shard');
    const keys = b.toString('utf8', keysAt, dataAt - 20).split('\0');
    const results: SteamMetadata[] = [];
    for (let i = 44; i < keysAt; i += 80) {
        const appId = u(i);
        if (!wanted.has(appId)) continue;
        let pos = dataAt + u(i + 4);
        const end = pos + u(i + 8) - 20;
        if (end > dataAt - 20 + u(32)) continue;
        const stack: string[] = [];
        let type = '', iconPath: string | null = null;
        while (pos < end) {
            const tag = b[pos++];
            if (tag === 8) {
                if (stack.length === 2 && stack[0] === 'appinfo' && stack[1] === 'common') {
                    if (type) results.push({ appId, type, iconPath });
                    break;
                }
                if (!stack.pop()) break;
                continue;
            }
            if (pos + 4 > end) break;
            const key = keys[u(pos)];
            pos += 4;
            if (!key || stack.length > 64) break;
            if (tag === 0) stack.push(key);
            else if (tag === 1) {
                const zero = b.subarray(pos, end).indexOf(0);
                if (zero < 0) break;
                if (stack.length === 2 && stack[1] === 'common') {
                    const value = b.toString('utf8', pos, pos + zero);
                    if (key === 'type') type = value;
                    if (key === 'icon' && /^[a-f0-9]{40}$/i.test(value)) iconPath = value;
                }
                pos += zero + 1;
            } else if ([2,3,4,6].includes(tag)) pos += 4;
            else if (tag === 7 || tag === 10) pos += 8;
            else break;
        }
    }
    return results;
}

export async function readSteamMetadata(cache: string, wanted: Set<number>,
    legacy: (file: string) => Promise<SteamMetadata[]>): Promise<Map<number, SteamMetadata>> {
    const result = new Map<number, SteamMetadata>();
    const dir = path.join(cache, 'appinfo');
    const files = (await fs.readdir(dir).catch(() => [] as string[])).filter(f => /^appinfo_[0-9a-f]{2}\.vdf$/i.test(f));
    for (let i = 0; i < files.length && result.size < wanted.size; i += 8) {
        await Promise.all(files.slice(i, i + 8).map(async name => {
            try {
                const file = path.join(dir, name);
                if ((await fs.stat(file)).size > 32 * 1024 * 1024) return;
                for (const app of parseShard(await fs.readFile(file), wanted)) result.set(app.appId, app);
            } catch { /* A missing or partially written shard must not discard other apps. */ }
        }));
    }
    const old = path.join(cache, 'appinfo.vdf');
    if (result.size < wanted.size) {
        try {
            await fs.access(old);
            for (const app of await legacy(old)) {
                if (wanted.has(app.appId) && !result.has(app.appId)) result.set(app.appId, app);
            }
        } catch { /* Missing metadata is handled by the manifest fallback. */ }
    }
    return result;
}

