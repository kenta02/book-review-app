import { describe, expect, it } from "vitest";
import { validateBookForm } from "./validateBookForm";

const valid = {
  title: "本",
  author: "山田",
  publicationYear: "2020",
  ISBN: "9784000000000",
  summary: "概要",
};

describe("validateBookForm", () => {
  it("正しい入力はエラーなし", () => {
    expect(validateBookForm(valid)).toEqual({});
  });

  it("空白だけの入力は未入力として扱う", () => {
    expect(validateBookForm({ ...valid, title: "  " }).title).toBeDefined();
  });

  it.each(["abc", "0", "-1", "2020.5", "10000"])(
    "出版年 %s はエラー",
    (publicationYear) => {
      expect(
        validateBookForm({ ...valid, publicationYear }).publicationYear,
      ).toBeDefined();
    },
  );

  it.each([
    ["title", 255],
    ["author", 255],
    ["ISBN", 20],
  ] as const)("%s は %i 文字まで", (field, max) => {
    const at = validateBookForm({ ...valid, [field]: "a".repeat(max) });
    const over = validateBookForm({ ...valid, [field]: "a".repeat(max + 1) });
    expect(at[field]).toBeUndefined();
    expect(over[field]).toBeDefined();
  });
});
