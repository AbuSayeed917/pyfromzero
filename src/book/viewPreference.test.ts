import { describe, expect, it } from "vitest";
import { parseViewPreference, VIEW_STORAGE_KEY } from "./viewPreference";

describe("parseViewPreference", () => {
  it("defaults to the book", () => {
    expect(parseViewPreference(null)).toBe("book");
  });

  it("reads a saved article preference", () => {
    expect(parseViewPreference("article")).toBe("article");
  });

  it("ignores anything unexpected", () => {
    expect(parseViewPreference("scroll")).toBe("book");
  });

  it("uses a versioned key", () => {
    expect(VIEW_STORAGE_KEY).toBe("pyfromzero.view.v1");
  });
});
