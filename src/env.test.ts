import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowedEnv } from './env.ts';

test('허용 목록에 든 이름만 넘긴다', () => {
  const env = { HOME: '/h', OPENAI_API_KEY: 'sk-x', ANTHROPIC_API_KEY: 'a', GITHUB_TOKEN: 'g', AWS_SECRET_ACCESS_KEY: 's', LC_ALL: 'ko_KR.UTF-8',
    EDITH_WORK: '/w', PATH: '/x', Path: 'C:\\x', SystemRoot: 'C:\\Windows', SSH_AUTH_SOCK: '/s', HERDR_ENV: '1', NPM_TOKEN: 'n' };
  assert.deepEqual(Object.keys(allowedEnv(env, {}, false)), ['HOME', 'LC_ALL', 'EDITH_WORK', 'PATH', 'Path', 'SSH_AUTH_SOCK', 'HERDR_ENV']);
  assert.equal(allowedEnv(env, { EXTRA: '1' }, false).EXTRA, '1');
});

test('Windows 는 다 넘기고 열쇠처럼 보이는 이름만 뺀다', () => {
  const env = { Path: 'C:\\x', SystemDrive: 'C:', 'ProgramFiles(x86)': 'C:\\P', JAVA_HOME: 'C:\\j', KEYBOARD_LAYOUT: 'ko', SSH_AUTH_SOCK: '\\\\.\\pipe\\a',
    OPENAI_API_KEY: 'sk', OPENAI_APIKEY: 'sk', AWS_ACCESS_KEY_ID: 'a', AWS_SECRET_ACCESS_KEY: 's', GH_TOKEN: 'g', PGPASSWORD: 'p', MYSQL_PWD: 'm', GOOGLE_APPLICATION_CREDENTIALS: 'c' };
  assert.deepEqual(Object.keys(allowedEnv(env, {}, true)), ['Path', 'SystemDrive', 'ProgramFiles(x86)', 'JAVA_HOME', 'KEYBOARD_LAYOUT', 'SSH_AUTH_SOCK']);
  assert.deepEqual(Object.keys(allowedEnv(env, {}, false)), ['Path', 'SSH_AUTH_SOCK']);   // macOS · Linux 는 허용 목록 그대로
});
