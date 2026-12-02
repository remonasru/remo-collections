import { describe, expect, it } from "bun:test";
import { PRODUCTS_PAGE_SIZE } from "../src/lib/store.ts";

describe("product listing pagination", () => {
  it("loads 16 products in each page", () => {
    expect(PRODUCTS_PAGE_SIZE).toBe(16);
  });
});