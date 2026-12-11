import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { EmporixClient } from "@viu/emporix-sdk";
import { EmporixProvider } from "../src/provider";
import { createMemoryStorage } from "../src/storage/memory";
import { useReorder } from "../src/hooks/use-reorder";
import type { ReactNode } from "react";

const server = setupServer(
  http.get("https://api.emporix.io/customerlogin/auth/anonymous/login", () =>
    HttpResponse.json({ access_token: "anon", token_type: "Bearer", expires_in: 3599, refresh_token: "r", sessionId: "s" }),
  ),
  http.get("https://api.emporix.io/customer-management/acme/legal-entities", () => HttpResponse.json([])),
);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function wrap() {
  const storage = createMemoryStorage({ initial: "cust" });
  storage.setCartId("cart-1");
  const client = new EmporixClient({
    tenant: "acme",
    credentials: { storefront: { clientId: "sf" } },
    logger: false,
  });
  return ({ children }: { children: ReactNode }) => (
    <EmporixProvider client={client} storage={storage} queryClient={new QueryClient()}>
      {children}
    </EmporixProvider>
  );
}

/** An order with `n` re-addable lines, `p-0` … `p-{n-1}`. */
function bigOrder(id: string, n: number) {
  return {
    id, status: "COMPLETED", currency: "CHF", totalPrice: n * 10,
    customer: { id: "c1" },
    entries: Array.from({ length: n }, (_, i) => ({
      id: `i${i}`,
      itemYrn: `urn:yaas:hybris:product:product:acme;p-${i}`,
      orderedAmount: 1,
      price: { priceId: `pr-${i}`, originalAmount: 10, effectiveAmount: 10, currency: "CHF" },
    })),
  };
}

/**
 * The cart spec caps `POST …/itemsBatch` at 200 items per request; the handler
 * refuses a larger body with a 400 and records every body size it receives.
 */
function cappedBatch(sizes: number[], firstYrns: string[] = []) {
  return http.post("https://api.emporix.io/cart/acme/carts/cart-1/itemsBatch", async ({ request }) => {
    const body = (await request.json()) as Array<{ itemYrn: string }>;
    sizes.push(body.length);
    firstYrns.push(body[0]!.itemYrn);
    if (body.length > 200) {
      return HttpResponse.json({ message: "The maximum batch size is 200." }, { status: 400 });
    }
    return HttpResponse.json(body.map((_, index) => ({ index, status: 201 })));
  });
}

describe("useReorder", () => {
  it("makes ONE batch call and returns { added }", async () => {
    let batchHits = 0;
    let batchBody: unknown = null;
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-1", () =>
        HttpResponse.json({
          id: "o-1", status: "COMPLETED", currency: "CHF", totalPrice: 30,
          customer: { id: "c1", email: "a@b.co" },
          entries: [
            { id: "i1", itemYrn: "urn:yaas:hybris:product:product:acme;p-1", orderedAmount: 2, price: { priceId: "pr-1", originalAmount: 10, effectiveAmount: 10, currency: "CHF" } },
            { id: "i2", itemYrn: "urn:yaas:hybris:product:product:acme;p-2", orderedAmount: 1, price: { priceId: "pr-2", originalAmount: 10, effectiveAmount: 10, currency: "CHF" } },
          ],
        }),
      ),
      http.post("https://api.emporix.io/cart/acme/carts/cart-1/itemsBatch", async ({ request }) => {
        batchHits += 1;
        batchBody = await request.json();
        return HttpResponse.json([
          { index: 0, status: 201, id: "ci-a" },
          { index: 1, status: 201, id: "ci-b" },
        ]);
      }),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    let res: { added: number; errors: unknown[] } | undefined;
    await act(async () => {
      res = await result.current.mutateAsync({ orderId: "o-1" });
    });
    expect(batchHits).toBe(1);
    expect(res?.added).toBe(2);
    expect(res?.errors).toEqual([]);
    expect(Array.isArray(batchBody)).toBe(true);
    expect((batchBody as unknown[]).length).toBe(2);
    expect((batchBody as Array<{ itemYrn?: string; quantity?: number; price?: { priceId?: string } }>)[0]).toMatchObject({
      itemYrn: "urn:yaas:hybris:product:product:acme;p-1",
      quantity: 2,
      price: { priceId: "pr-1" },
    });
  });

  it("collects partial failures from the batch response", async () => {
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-1", () =>
        HttpResponse.json({
          id: "o-1", status: "COMPLETED", currency: "CHF", totalPrice: 20,
          customer: { id: "c1", email: "a@b.co" },
          entries: [
            { id: "i1", itemYrn: "urn:yaas:hybris:product:product:acme;p-ok", orderedAmount: 1, price: { priceId: "pr-ok", originalAmount: 10, effectiveAmount: 10, currency: "CHF" } },
            { id: "i2", itemYrn: "urn:yaas:hybris:product:product:acme;p-gone", orderedAmount: 1, price: { priceId: "pr-gone", originalAmount: 10, effectiveAmount: 10, currency: "CHF" } },
          ],
        }),
      ),
      http.post("https://api.emporix.io/cart/acme/carts/cart-1/itemsBatch", () =>
        HttpResponse.json([
          { index: 0, status: 201, id: "ci-a" },
          { index: 1, status: 404, errorMessage: "product discontinued" },
        ]),
      ),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    let res: { added: number; errors: unknown[] } | undefined;
    await act(async () => {
      res = await result.current.mutateAsync({ orderId: "o-1" });
    });
    expect(res?.added).toBe(1);
    expect(res?.errors).toHaveLength(1);
    expect((res?.errors[0] as Error).message).toMatch(/status=404/);
    expect((res?.errors[0] as Error).message).toMatch(/discontinued/);
  });

  it("short-circuits on empty order (no batch call)", async () => {
    let batchHits = 0;
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-empty", () =>
        HttpResponse.json({
          id: "o-empty", status: "COMPLETED", currency: "CHF", totalPrice: 0,
          customer: { id: "c1", email: "a@b.co" }, entries: [],
        }),
      ),
      http.post("https://api.emporix.io/cart/acme/carts/cart-1/itemsBatch", () => {
        batchHits += 1;
        return HttpResponse.json([]);
      }),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    let res: { added: number; errors: unknown[] } | undefined;
    await act(async () => {
      res = await result.current.mutateAsync({ orderId: "o-empty" });
    });
    expect(batchHits).toBe(0);
    expect(res?.added).toBe(0);
    expect(res?.errors).toEqual([]);
  });

  it("splits an order over 200 re-addable lines into batches the cart accepts", async () => {
    const sizes: number[] = [];
    const firstYrns: string[] = [];
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-big", () => HttpResponse.json(bigOrder("o-big", 450))),
      cappedBatch(sizes, firstYrns),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    let res: { added: number; errors: unknown[] } | undefined;
    await act(async () => {
      res = await result.current.mutateAsync({ orderId: "o-big" });
    });
    expect(sizes).toEqual([200, 200, 50]);
    // Batches go out one after another, so the cart keeps the order's line sequence.
    expect(firstYrns).toEqual([
      "urn:yaas:hybris:product:product:acme;p-0",
      "urn:yaas:hybris:product:product:acme;p-200",
      "urn:yaas:hybris:product:product:acme;p-400",
    ]);
    expect(res?.added).toBe(450);
    expect(res?.errors).toEqual([]);
  });

  it("keeps an order of exactly 200 lines in one batch call", async () => {
    const sizes: number[] = [];
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-200", () => HttpResponse.json(bigOrder("o-200", 200))),
      cappedBatch(sizes),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    let res: { added: number; errors: unknown[] } | undefined;
    await act(async () => {
      res = await result.current.mutateAsync({ orderId: "o-200" });
    });
    expect(sizes).toEqual([200]);
    expect(res?.added).toBe(200);
  });

  it("reports a rejected line by its index across all batches, not within its batch", async () => {
    const sizes: number[] = [];
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-big", () => HttpResponse.json(bigOrder("o-big", 250))),
      http.post("https://api.emporix.io/cart/acme/carts/cart-1/itemsBatch", async ({ request }) => {
        const body = (await request.json()) as unknown[];
        sizes.push(body.length);
        if (body.length > 200) return HttpResponse.json({ message: "too large" }, { status: 400 });
        return HttpResponse.json(
          body.map((_, index) =>
            sizes.length === 2 && index === 10
              ? { index, status: 404, errorMessage: "product discontinued" }
              : { index, status: 201 },
          ),
        );
      }),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    let res: { added: number; errors: unknown[] } | undefined;
    await act(async () => {
      res = await result.current.mutateAsync({ orderId: "o-big" });
    });
    expect(sizes).toEqual([200, 50]);
    expect(res?.added).toBe(249);
    expect(res?.errors).toHaveLength(1);
    expect((res?.errors[0] as Error).message).toMatch(/entry 210: status=404 product discontinued/);
  });

  it("reports a later batch that fails outright instead of discarding the lines already added", async () => {
    const sizes: number[] = [];
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-big", () => HttpResponse.json(bigOrder("o-big", 250))),
      http.post("https://api.emporix.io/cart/acme/carts/cart-1/itemsBatch", async ({ request }) => {
        const body = (await request.json()) as unknown[];
        sizes.push(body.length);
        if (sizes.length === 2) return HttpResponse.json({ message: "cart is locked" }, { status: 400 });
        return HttpResponse.json(body.map((_, index) => ({ index, status: 201 })));
      }),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    let res: { added: number; errors: unknown[] } | undefined;
    await act(async () => {
      res = await result.current.mutateAsync({ orderId: "o-big" });
    });
    expect(sizes).toEqual([200, 50]);
    expect(res?.added).toBe(200);
    expect(res?.errors).toHaveLength(1);
    expect((res?.errors[0] as Error).message).toMatch(/entries 200-249/);
    expect((res?.errors[0] as Error).cause).toBeInstanceOf(Error);
  });

  it("still throws when the first batch fails outright and nothing was added", async () => {
    server.use(
      http.get("https://api.emporix.io/order-v2/acme/orders/o-1", () => HttpResponse.json(bigOrder("o-1", 2))),
      http.post("https://api.emporix.io/cart/acme/carts/cart-1/itemsBatch", () =>
        HttpResponse.json({ message: "cart is locked" }, { status: 400 }),
      ),
    );
    const { result } = renderHook(() => useReorder(), { wrapper: wrap() });
    await act(async () => {
      await expect(result.current.mutateAsync({ orderId: "o-1" })).rejects.toThrow();
    });
  });
});
