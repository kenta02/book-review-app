import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/apiClient";
import { ApiHttpError } from "../errors/AppError";
import { BookCreatePage } from "./BookCreatePage";

let currentRole: "admin" | "user" | null = "admin";
let authStatus = "authenticated";
vi.mock("../auth/useAuth", () => ({
  useAuth: () => ({
    user: currentRole ? { id: 1, role: currentRole } : null,
    status: authStatus,
  }),
}));
vi.mock("../api/apiClient", () => ({ apiClient: { createBook: vi.fn() } }));
// レイアウト（ヘッダー等）はこのテストの関心ではない
vi.mock("../components/layouts/MainLayout", () => ({
  MainLayout: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));

const createBookMock = vi.mocked(apiClient.createBook);

/** 追加ページを、遷移先の詳細ページつきで描画する */
const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/books/new"]}>
      <Routes>
        <Route path="/books/new" element={<BookCreatePage />} />
        <Route path="/books/10" element={<p>詳細ページ</p>} />
      </Routes>
    </MemoryRouter>,
  );

/** すべての項目を入力して送信する */
const fillAndSubmit = () => {
  const inputs = {
    タイトル: " 新しい本 ",
    著者: "山田",
    出版年: "2020",
    ISBN: "9784000000000",
    概要: "概要です",
  };
  for (const [label, value] of Object.entries(inputs)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole("button", { name: "追加" }));
};

describe("BookCreatePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentRole = "admin";
    authStatus = "authenticated";
  });

  it("入力して追加すると、整形した値を送って詳細ページへ移動する", async () => {
    createBookMock.mockResolvedValue({ data: { id: 10 } } as Awaited<
      ReturnType<typeof apiClient.createBook>
    >);
    renderPage();
    fillAndSubmit();

    expect(await screen.findByText("詳細ページ")).toBeInTheDocument();
    expect(createBookMock).toHaveBeenCalledWith({
      title: "新しい本",
      author: "山田",
      publicationYear: 2020,
      ISBN: "9784000000000",
      summary: "概要です",
    });
  });

  it("未入力では API を呼ばず、項目ごとのエラーを表示する", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "追加" }));

    expect(screen.getByText("タイトルを入力してください")).toBeInTheDocument();
    expect(screen.getByText("概要を入力してください")).toBeInTheDocument();
    expect(createBookMock).not.toHaveBeenCalled();
  });

  it.each([
    [409, "すでに登録されています"],
    [403, "権限がありません"],
    [401, "もう一度ログインしてください"],
  ])("保存が %i で失敗したら日本語で表示する", async (status, message) => {
    createBookMock.mockRejectedValue(new ApiHttpError(status));
    renderPage();
    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });

  it.each(["user", null] as const)(
    "管理者以外（%s）にはフォームを出さない",
    (role) => {
      currentRole = role;
      renderPage();

      expect(screen.getByRole("alert")).toHaveTextContent("管理者のみ");
      expect(screen.queryByLabelText("タイトル")).not.toBeInTheDocument();
    },
  );

  it("認証の確認中は「管理者のみ」を出さない", () => {
    currentRole = null;
    authStatus = "loading";
    renderPage();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
