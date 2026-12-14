import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { auth, type CartItemsBatchResponse, type Order } from "@viu/emporix-sdk";
import { useEmporix } from "../provider";
import { emporixKey } from "./internal/query-keys";

export interface UseReorderVars {
  orderId: string;
  saasToken?: string;
}

/** Most items `POST /carts/{id}/itemsBatch` accepts in one request. */
const REORDER_BATCH_SIZE = 200;

export interface UseReorderResult {
  added: number;
  errors: unknown[];
}

/**
 * Re-populates the active cart from a past order via a single
 * `cart.addItemsBatch` call. Best-effort: item-level failures land in
 * `errors[]` instead of throwing; partial-success result shape stays
 * `{ added, errors }`.
 *
 * Emporix's batch endpoint caps at 200 items per request, so a larger order
 * goes out in consecutive batches of up to 200, in order. A per-entry error
 * carries the index the line would have had in a single unbatched call. A
 * batch that fails outright after an earlier one landed is reported in
 * `errors[]` rather than thrown — the cart already holds the earlier lines, and
 * throwing would hide `added` and skip the cart invalidation. A failure of the
 * first batch still throws: nothing was added.
 */
export function useReorder(): UseMutationResult<UseReorderResult, unknown, UseReorderVars> {
  const { client, storage } = useEmporix();
  const qc = useQueryClient();
  return useMutation<UseReorderResult, unknown, UseReorderVars>({
    mutationKey: ["emporix", "orders", "reorder"],
    mutationFn: async ({ orderId, saasToken }) => {
      const token = storage.getCustomerToken();
      if (!token) throw new Error("useReorder: requires a logged-in customer");
      const ctx = auth.customer(token);

      const order = await qc.fetchQuery<Order>({
        queryKey: emporixKey("orders", [orderId], { tenant: client.tenant, authKind: ctx.kind }),
        queryFn: () =>
          client.orders.get(orderId, ctx, saasToken ? { saasToken } : {}),
      });

      const cartId = storage.getCartId();
      if (!cartId) throw new Error("useReorder: no active cart id in storage");

      // The cart requires a price row (priceId + amounts) per item, so re-add
      // each order entry with the price it was ordered at. Entries lacking an
      // itemYrn or a complete price can't be re-added and are skipped.
      // (Prices are re-validated server-side at checkout; a stale priceId may
      // be rejected then — re-resolve via matchByContext if that matters.)
      const batchBody = (order.entries ?? [])
        .map((entry) => {
          const p = entry.price;
          if (
            !entry.itemYrn ||
            !p?.priceId ||
            p.originalAmount === undefined ||
            p.effectiveAmount === undefined ||
            !p.currency
          ) {
            return null;
          }
          return {
            itemYrn: entry.itemYrn,
            quantity: entry.orderedAmount ?? entry.amount,
            price: {
              priceId: p.priceId,
              originalAmount: p.originalAmount,
              effectiveAmount: p.effectiveAmount,
              currency: p.currency,
            },
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      if (batchBody.length === 0) return { added: 0, errors: [] };
      let added = 0;
      const errors: unknown[] = [];
      for (let offset = 0; offset < batchBody.length; offset += REORDER_BATCH_SIZE) {
        const batch = batchBody.slice(offset, offset + REORDER_BATCH_SIZE);
        let res: CartItemsBatchResponse;
        try {
          res = await client.carts.addItemsBatch(cartId, batch as never, ctx);
        } catch (err) {
          if (offset === 0) throw err;
          errors.push(
            new Error(
              `addItemsBatch entries ${offset}-${offset + batch.length - 1}: ${err instanceof Error ? err.message : String(err)}`,
              { cause: err },
            ),
          );
          continue;
        }
        for (const entry of res) {
          if (entry.status >= 200 && entry.status < 300) {
            added += 1;
          } else {
            errors.push(
              new Error(
                `addItemsBatch entry ${entry.index !== undefined ? offset + entry.index : "?"}: status=${entry.status}${entry.errorMessage ? " " + entry.errorMessage : ""}`,
              ),
            );
          }
        }
      }
      return { added, errors };
    },
    onSuccess: () => {
      qc.invalidateQueries({ predicate: (q) => Array.isArray(q.queryKey) && q.queryKey[1] === "cart" });
    },
  });
}
