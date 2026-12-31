import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { FieldErrors } from "../../auth/validateAuthForm";
import { normalizeError } from "../../errors/normalizeError";
import type { CreateBookRequest } from "../../types";
import { TextField } from "../auth/TextField";
import { getBookSaveErrorMessage } from "./bookErrorMessage";
import {
  toBookRequest,
  validateBookForm,
  type BookFormValues,
} from "./validateBookForm";

interface BookFormProps {
  /** 入力欄の初期値（追加は空、編集は現在の値） */
  readonly initialValues: BookFormValues;
  /** 送信ボタンの文言 */
  readonly submitLabel: string;
  /** 「キャンセル」の移動先 */
  readonly cancelTo: string;
  /** 検証を通った値を保存する。失敗時は例外を投げる（フォーム内に表示する） */
  readonly onSubmit: (book: CreateBookRequest) => Promise<void>;
}

/**
 * 書籍の追加・編集で共通に使う入力フォーム。
 * 送信前に入力を検証し、保存に失敗したら日本語のメッセージを表示する。
 * @param props - 初期値・ボタン文言・キャンセル先・保存処理
 * @example
 * <BookForm initialValues={EMPTY_BOOK} submitLabel="追加" cancelTo="/dashboard"
 *   onSubmit={async (book) => { await apiClient.createBook(book); }} />
 */
export function BookForm({
  initialValues,
  submitLabel,
  cancelTo,
  onSubmit,
}: BookFormProps) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<CreateBookRequest>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /**
   * 入力値を更新し、編集した項目のエラーとフォーム全体のエラーを消す。
   * @param field - 編集した項目
   * @returns 入力欄の onChange に渡す関数
   * @example
   * <TextField onChange={handleChange("title")} />
   */
  const handleChange = (field: keyof BookFormValues) => (value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  /**
   * 入力を検証して保存する。入力エラーがあれば API は呼ばない。
   * @param event - フォーム送信イベント（ページ再読み込みを止める）
   * @example
   * <form onSubmit={handleSubmit}>
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validateBookForm(values);
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true); // 二重送信を防ぐ
    try {
      await onSubmit(toBookRequest(values));
    } catch (error) {
      setFormError(getBookSaveErrorMessage(normalizeError(error)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && (
        <p
          role="alert"
          className="rounded bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300"
        >
          {formError}
        </p>
      )}
      <TextField
        id="title"
        label="タイトル"
        value={values.title}
        onChange={handleChange("title")}
        error={fieldErrors.title}
      />
      <TextField
        id="author"
        label="著者"
        value={values.author}
        onChange={handleChange("author")}
        error={fieldErrors.author}
      />
      <TextField
        id="publicationYear"
        label="出版年"
        value={values.publicationYear}
        onChange={handleChange("publicationYear")}
        error={fieldErrors.publicationYear}
      />
      <TextField
        id="ISBN"
        label="ISBN"
        value={values.ISBN}
        onChange={handleChange("ISBN")}
        error={fieldErrors.ISBN}
      />
      <div className="flex flex-col gap-1">
        <label
          htmlFor="summary"
          className="text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          概要
        </label>
        <textarea
          id="summary"
          rows={5}
          value={values.summary}
          onChange={(e) => handleChange("summary")(e.target.value)}
          aria-invalid={fieldErrors.summary ? true : undefined}
          aria-describedby={fieldErrors.summary ? "summary-error" : undefined}
          className="rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
        />
        {fieldErrors.summary && (
          <p
            id="summary-error"
            className="text-sm text-red-600 dark:text-red-400"
          >
            {fieldErrors.summary}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-3">
        <Link
          to={cancelTo}
          className="rounded border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700! dark:border-slate-700 dark:text-gray-200!"
        >
          キャンセル
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-purple-600! px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700! disabled:opacity-60"
        >
          {submitting ? "保存中..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
