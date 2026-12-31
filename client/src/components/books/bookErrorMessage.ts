import type { AppError } from "../../errors/AppError";
import { ERROR_CODES } from "../../errors/errorCodes";

/**
 * 書籍の削除で起きたエラーを、利用者に見せる日本語メッセージに変換する。
 * サーバーのメッセージ（英語）はそのまま出さず、エラーコード・ステータスから決める。
 * 409 はサーバーが「関連データあり（レビューなどが紐づいている）」で削除を拒否したときに返す。
 * @param error - normalizeError 済みの AppError
 * @returns 画面に表示するメッセージ
 * @example
 * getBookDeleteErrorMessage(new AppError(ERROR_CODES.VALIDATION_ERROR, "x", 409));
 * // => "レビューなどの関連データがあるため、この書籍は削除できません"
 */
export function getBookDeleteErrorMessage(error: AppError): string {
  // 409 は errorCode が VALIDATION_ERROR に正規化されるため、先にステータスで判定する
  if (error.statusCode === 409) {
    return "レビューなどの関連データがあるため、この書籍は削除できません";
  }

  switch (error.errorCode) {
    case ERROR_CODES.FORBIDDEN:
      return "書籍を削除する権限がありません";
    case ERROR_CODES.NOT_FOUND:
      return "対象の書籍が見つかりません。すでに削除されている可能性があります";
    case ERROR_CODES.UNAUTHORIZED:
      return "ログインの有効期限が切れました。もう一度ログインしてください";
    case ERROR_CODES.NETWORK_ERROR:
      return "通信に失敗しました。ネットワークを確認して、もう一度お試しください";
    case ERROR_CODES.SERVER_ERROR:
      return "サーバーでエラーが発生しました。しばらくしてからお試しください";
    default:
      return "書籍を削除できませんでした。もう一度お試しください";
  }
}

/**
 * 書籍の追加・編集で起きたエラーを、利用者に見せる日本語メッセージに変換する。
 * 409 は ISBN 重複と「タイトル＋著者」重複の両方で返り、区別できないため併記する。
 * @param error - normalizeError 済みの AppError
 * @returns 画面に表示するメッセージ
 * @example
 * getBookSaveErrorMessage(new AppError(ERROR_CODES.FORBIDDEN, "x", 403));
 * // => "書籍を保存する権限がありません"
 */
export function getBookSaveErrorMessage(error: AppError): string {
  // 409 は errorCode が VALIDATION_ERROR に正規化されるため、先にステータスで判定する
  if (error.statusCode === 409) {
    return "同じISBN、または同じタイトルと著者の書籍がすでに登録されています";
  }

  switch (error.errorCode) {
    case ERROR_CODES.VALIDATION_ERROR:
      return "入力内容を確認してください";
    case ERROR_CODES.FORBIDDEN:
      return "書籍を保存する権限がありません";
    case ERROR_CODES.NOT_FOUND:
      return "対象の書籍が見つかりません。すでに削除されている可能性があります";
    case ERROR_CODES.UNAUTHORIZED:
      return "ログインの有効期限が切れました。もう一度ログインしてください";
    case ERROR_CODES.NETWORK_ERROR:
      return "通信に失敗しました。ネットワークを確認して、もう一度お試しください";
    case ERROR_CODES.SERVER_ERROR:
      return "サーバーでエラーが発生しました。しばらくしてからお試しください";
    default:
      return "書籍を保存できませんでした。もう一度お試しください";
  }
}
