import bcrypt from 'bcrypt';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type UserModel = typeof import('../src/models/Users').default;
type UserInstance = InstanceType<UserModel>;

const WINDOW_MS = 15 * 60 * 1000;

describe('ログインの試行回数制限', () => {
  let app: express.Express;
  let User: UserModel;

  const login = (body: object = { email: 'user@example.com', password: 'password123' }) =>
    request(app).post('/api/auth/login').send(body);

  const fail = async (times: number) => {
    for (let i = 0; i < times; i += 1) {
      expect((await login()).status).toBe(401);
    }
  };

  const succeedOnce = () => {
    vi.spyOn(User, 'findOne').mockResolvedValueOnce({
      id: 1,
      toJSON: () => ({ id: 1, username: 'u', email: 'user@example.com', role: 'user' }),
      get: () => 'hashed',
    } as unknown as UserInstance);
    vi.spyOn(bcrypt, 'compare').mockImplementationOnce((async () => true) as typeof bcrypt.compare);
  };

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('JWT_SECRET', 'test-jwt-secret');
    // 回数はモジュール内のメモリに残るため、テストごとに読み込み直す
    vi.resetModules();
    const { default: authRouter } = await import('../src/routes/auth');
    const { apiErrorHandler } = await import('../src/middleware/errorHandler');
    ({ default: User } = await import('../src/models/Users'));
    vi.spyOn(User, 'findOne').mockResolvedValue(null);

    app = express();
    app.use(express.json());
    app.use('/api/auth', authRouter);
    app.use(apiErrorHandler);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('認証失敗が 10 回を超えると 429 を返す', async () => {
    await fail(10);

    const res = await login();

    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many login attempts. Please try again later',
      },
    });
  });

  it('制限中は正しいパスワードでも 429 を返す', async () => {
    await fail(10);
    succeedOnce();

    expect((await login()).status).toBe(429);
  });

  it('成功したログインは数えない', async () => {
    await fail(9);
    succeedOnce();
    expect((await login()).status).toBe(200);

    await fail(1);
    expect((await login()).status).toBe(429);
  });

  it('入力エラーは数えない', async () => {
    for (let i = 0; i < 11; i += 1) {
      expect((await login({ email: 'bad' })).status).toBe(400);
    }
    await fail(1);
  });

  it('15 分経過すると解除される', async () => {
    await fail(10);
    expect((await login()).status).toBe(429);

    vi.setSystemTime(Date.now() + WINDOW_MS + 1000);

    await fail(1);
  });

  it('register は制限しない', async () => {
    await fail(10);

    const res = await request(app).post('/api/auth/register').send({});

    expect(res.status).toBe(400);
  });
});
