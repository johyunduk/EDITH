// 프로토타입 파일 — 답의 `> [!프로토타입]` 상자가 가리키는 HTML 을 화면(폰 포함)에 내준다.
// 화면은 /api/proto 로 파일마다 상태(있나 · 고친 시각)와 주소를 받는다. 주소는 /proto/<표>/<파일 이름> — 표는 그 파일의 폴더와 그 폴더에 건 서명이라,
// 같은 폴더의 그림 · 글꼴(상대 경로)은 열쇠 쿠키 없이 받고(sandbox iframe 은 쿠키를 싣지 않는다) 그 폴더 밖은 못 연다.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { realpathSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, sep } from 'node:path';
import { HOME } from './config.ts';

const sign = (key: string, dir: string) => createHmac('sha256', key).update(dir).digest('base64url').slice(0, 22);
const tokenOf = (key: string, dir: string) => `${Buffer.from(dir).toString('base64url')}.${sign(key, dir)}`;
const real = (p: string) => { try { return realpathSync(p); } catch { return undefined; } };

export type Proto = { path: string; name: string; exists: boolean; mtime?: number; url?: string };

// 상자의 경로들 → 파일마다 상태와 주소. ~/ 는 홈, 상대 경로는 열 수 없는 것으로(없음).
export function protoInfo(key: string, paths: string[], home = HOME): Proto[] {
  return paths.slice(0, 20).map(path => {
    const abs = path.startsWith('~/') ? join(home, path.slice(2)) : path, file = isAbsolute(abs) ? real(abs) : undefined;
    const st = file ? statSync(file, { throwIfNoEntry: false }) : undefined, name = basename(path);
    if (!file || !st?.isFile()) return { path, name, exists: false };
    return { path, name, exists: true, mtime: Math.round(st.mtimeMs), url: `/proto/${tokenOf(key, dirname(file))}/${encodeURIComponent(basename(file))}` };
  });
}

// /proto/<표>/<나머지> → 그 폴더 안의 파일. 서명이 틀리거나 폴더 밖(../ · 밖을 가리키는 링크)이면 undefined.
export function protoFile(key: string, token: string, rest: string) {
  const [b = '', s = ''] = token.split('.'), dir = Buffer.from(b, 'base64url').toString(), want = sign(key, dir);
  if (!isAbsolute(dir) || s.length !== want.length || !timingSafeEqual(Buffer.from(s), Buffer.from(want))) return undefined;
  const file = real(join(dir, rest));
  return file?.startsWith(dir + sep) && statSync(file).isFile() ? file : undefined;
}
