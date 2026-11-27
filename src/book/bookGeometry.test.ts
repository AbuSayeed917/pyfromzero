import { describe, expect, it } from "vitest";
import { computeBookLayout } from "./bookGeometry";

describe("computeBookLayout", () => {
  it("shows a spread on a wide, landscape screen", () => {
    expect(computeBookLayout(1400, 900).mode).toBe("spread");
  });

  it("shows one page on a phone", () => {
    const layout = computeBookLayout(390, 844);

    expect(layout.mode).toBe("single");
    expect(layout.scale).toBeLessThan(1);
  });

  it("never scales above 1.5", () => {
    expect(computeBookLayout(5000, 4000).scale).toBe(1.5);
  });
});

describe("page sizes", () => {
  it("gives phones a compact page shown at nearly full size, so text stays readable", () => {
    const layout = computeBookLayout(390, 844);

    expect(layout.pageSize.name).toBe("compact");
    expect(layout.scale).toBeGreaterThanOrEqual(0.95);
  });

  it("keeps the regular page on tablets and desktops", () => {
    expect(computeBookLayout(1400, 900).pageSize.name).toBe("regular");
    expect(computeBookLayout(800, 1100).pageSize.name).toBe("regular");
  });
});
