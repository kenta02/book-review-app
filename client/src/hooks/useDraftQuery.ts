import { useState } from "react";
import type { BookListQuery } from "../types";

/**
 * 入力中の検索条件を管理し、URL が変わったら URL の条件に合わせ直す。
 *
 * 背景: 以前は useEffect で同期していたが、古い入力値で一度描画してから描き直すため、
 * 描画中に state を調整する方式にした。`key` でのリセットは入力欄が作り直されて
 * フォーカスが外れるため使わない。
 *
 * @param search - 現在の URL のクエリ文字列（これが変わったら入力値を破棄する）
 * @param appliedQuery - search から導出した、適用済みの検索条件
 * @returns 入力中の条件と、その更新関数
 *
 * @example
 * const [draftQuery, setDraftQuery] = useDraftQuery(location.search, appliedQuery);
 * setDraftQuery({ ...draftQuery, keyword: "React" }); // URL はまだ変わらない
 */
export function useDraftQuery(search: string, appliedQuery: BookListQuery) {
  const [draftQuery, setDraftQuery] = useState<BookListQuery>(appliedQuery);
  const [syncedSearch, setSyncedSearch] = useState(search);

  // 描画中の setState は、この条件が必ず偽になる値を同時に保存して無限ループを防ぐ
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    setDraftQuery(appliedQuery);
  }

  return [draftQuery, setDraftQuery] as const;
}
