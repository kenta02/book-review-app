import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/apiClient";
import { useAuth } from "../auth/useAuth";
import { BookForm } from "../components/books/BookForm";
import { MainLayout } from "../components/layouts/MainLayout";
import type { CreateBookRequest } from "../types";

const EMPTY_BOOK = {
  title: "",
  author: "",
  publicationYear: "",
  ISBN: "",
  summary: "",
};

/**
 * 書籍の追加ページ（/books/new）。管理者だけが使える。
 * 画面の出し分けは表示のためで、権限の判定はサーバーが行う。
 * @example
 * <Route path="/books/new" element={<BookCreatePage />} />
 */
export function BookCreatePage() {
  const { user, status } = useAuth();
  const navigate = useNavigate();

  /**
   * 書籍を登録して、その書籍の詳細ページへ移動する。
   * replace するのは、「戻る」で入力済みフォームに戻って二重登録しないようにするため。
   * @param book - 検証済みの登録内容
   * @example
   * await handleCreate({ title: "本", author: "山田", publicationYear: 2020, ISBN: "1", summary: "x" });
   */
  const handleCreate = async (book: CreateBookRequest) => {
    const res = await apiClient.createBook(book);
    navigate(`/books/${res.data.id}`, { replace: true });
  };

  return (
    <MainLayout>
      <div className="w-full max-w-xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900 dark:text-white">
          書籍を追加
        </h1>
        {/* 認証の確認中は、管理者にも一瞬「管理者のみ」が出ないように待つ */}
        {status === "loading" ? (
          <p className="text-gray-500">読み込み中...</p>
        ) : user?.role !== "admin" ? (
          <p role="alert" className="text-red-500">
            管理者のみ利用できます。
          </p>
        ) : (
          <BookForm
            initialValues={EMPTY_BOOK}
            submitLabel="追加"
            cancelTo="/dashboard"
            onSubmit={handleCreate}
          />
        )}
      </div>
    </MainLayout>
  );
}
