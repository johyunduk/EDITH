import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowedEnv } from './env.ts';

test('허용 목록에 든 이름만 넘긴다', () => {
  const env = { HOME: '/h', OPENAI_API_KEY: 'sk-x', ANTHROPIC_API_KEY: 'a', GITHUB_TOKEN: 'g', AWS_SECRET_ACCESS_KEY: 's', LC_ALL: 'ko_KR.UTF-8',
    EDITH_WORK: '/w', PATH: '/x', Path: 'C:\\x', SystemRoot: 'C:\\Windows', SSH_AUTH_SOCK: '/s', HERDR_ENV: '1', NPM_TOKEN: 'n' };
  assert.deepEqual(Object.keys(allowedEnv(env)), ['HOME', 'LC_ALL', 'EDITH_WORK', 'PATH', 'Path', 'SystemRoot', 'SSH_AUTH_SOCK', 'HERDR_ENV']);
  assert.equal(allowedEnv(env, { EXTRA: '1' }).EXTRA, '1');
});
