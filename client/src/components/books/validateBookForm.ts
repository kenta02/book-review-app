import type { FieldErrors } from "../../auth/validateAuthForm";
import type { CreateBookRequest } from "../../types";

/** フォームの入力値。入力欄の値はすべて文字列で持ち、送信時に変換する */
export type BookFormValues = Record<keyof CreateBookRequest, string>;

// サーバーの DB 定義（server/src/models/Book.ts）に合わせた最大文字数
export const BOOK_MAX_LENGTH = { title: 255, author: 255, ISBN: 20 } as const;

/**
 * 書籍フォームの入力チェック。
 * サーバーの入力チェックで必須なのは title / author だけだが、
 * DB は 5 項目すべて空を許可しないため、画面側ではすべて必須にする。
 * @param values - 入力値（前後の空白は除いて判定する）
 * @returns 項目ごとのエラー。空オブジェクトなら入力は正しい
 * @example
 * validateBookForm({ title: "", author: "山田", publicationYear: "abc", ISBN: "1", summary: "x" });
 * // => { title: "タイトルを入力してください", publicationYear: "出版年は1〜9999の整数で入力してください" }
 */
export function validateBookForm(
  values: BookFormValues,
): FieldErrors<CreateBookRequest> {
  const labels = {
    title: "タイトル",
    author: "著者",
    publicationYear: "出版年",
    ISBN: "ISBN",
    summary: "概要",
  } as const;
  const errors: FieldErrors<CreateBookRequest> = {};

  // 必須チェックは全項目で共通
  for (const field of Object.keys(labels) as (keyof BookFormValues)[]) {
    if (!values[field].trim()) {
      errors[field] = `${labels[field]}を入力してください`;
    }
  }

  for (const field of ["title", "author", "ISBN"] as const) {
    if (values[field].trim().length > BOOK_MAX_LENGTH[field]) {
      errors[field] =
        `${labels[field]}は${BOOK_MAX_LENGTH[field]}文字以内で入力してください`;
    }
  }

  const year = values.publicationYear.trim();
  if (year && (!/^\d{1,4}$/.test(year) || Number(year) < 1)) {
    errors.publicationYear = "出版年は1〜9999の整数で入力してください";
  }

  return errors;
}

/**
 * 検証済みの入力値を、API に送る形に変換する。
 * @param values - validateBookForm でエラーがなかった入力値
 * @returns 前後の空白を除き、出版年を数値にしたリクエスト
 * @example
 * toBookRequest({ title: " 本 ", author: "山田", publicationYear: "2020", ISBN: "1", summary: "x" });
 * // => { title: "本", author: "山田", publicationYear: 2020, ISBN: "1", summary: "x" }
 */
export function toBookRequest(values: BookFormValues): CreateBookRequest {
  return {
    title: values.title.trim(),
    author: values.author.trim(),
    publicationYear: Number(values.publicationYear.trim()),
    ISBN: values.ISBN.trim(),
    summary: values.summary.trim(),
  };
}
