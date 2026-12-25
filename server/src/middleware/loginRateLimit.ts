import { rateLimit } from 'express-rate-limit';

import { ERROR_MESSAGES } from '../constants/error-messages';
import { ApiError } from '../errors/ApiError';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

/**
 * ログインの総当たりを防ぐため、IP ごとの認証失敗回数を制限します。
 *
 * 回数はプロセスのメモリに保存するため、再起動で消え、複数台では共有されません。
 */
export const loginRateLimit = rateLimit({
  windowMs: WINDOW_MS,
  limit: MAX_FAILURES,
  // 認証失敗（401）だけを数える。成功や入力エラーは対象外
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 401,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new ApiError(429, 'TOO_MANY_REQUESTS', ERROR_MESSAGES.TOO_MANY_LOGIN_ATTEMPTS));
  },
});
