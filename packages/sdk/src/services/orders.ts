import type { ClientContext, PaginatedItems } from "../core/context";
import { requestPage } from "../core/paged";
import type { AuthContext } from "../core/auth";
import { resolveQuery, type QueryFor } from "../core/query";
import type {
  Order,
  OrderStatus,
  OrderUpdateDto,
  SalesOrder,
  Transition,
  SalesOrderCreationDto,
  ResourceLocation,
  SearchRequest,
  HistoricalTransitionsResponse,
  OrderCalculationDto,
  OrderEntriesDto,
  OrderSplitRequest,
  OrderSplitResponse,
} from "../generated/order-v2";

/**
 * Salesorder PATCH body. The generated `orderUpdateDto` models a full order
 * (it requires `entries`/`customer`), but `PATCH /salesorders/{id}` accepts a
 * subset — so the SDK exposes a partial of it.
 */
export type SalesOrderPatch = Partial<OrderUpdateDto>;

/** Body for creating a sales-order as an employee (`POST /salesorders`). */
export type SalesOrderCreateInput = SalesOrderCreationDto;

/** Id/location envelope returned when a sales-order is created. */
export type SalesOrderCreated = ResourceLocation;

/** Body for a full sales-order replace (`PUT /salesorders/{id}`). */
export type SalesOrderReplaceInput = OrderUpdateDto;

/** Body for `salesOrders.search` (`POST /salesorders/search`). */
export type SalesOrderSearchInput = SearchRequest;

/** Response of `salesOrders.listHistoricalTransitions`. */
export type SalesOrderHistoricalTransitions = HistoricalTransitionsResponse;

/** Body for `salesOrders.calculate` (`POST /salesorders/{id}/calculations`). */
export type SalesOrderCalculationInput = OrderCalculationDto;

/** Body for `salesOrders.updateEntries` (`POST /salesorders/{id}/entries`). */
export type SalesOrderEntriesInput = OrderEntriesDto;

/** Body for `salesOrders.split` (`POST /salesorders/{id}/split`). */
export type SalesOrderSplitInput = OrderSplitRequest;

/** Response of `salesOrders.split`. */
export type SalesOrderSplitResult = OrderSplitResponse;

/** Options for `salesOrders.list`. */
export interface ListSalesOrdersOptions {
  pageNumber?: number;
  pageSize?: number;
  sort?: string;
  fields?: string;
  /** A `q` filter — raw DSL string or a built filter for entity "ORDER". */
  q?: QueryFor<"ORDER">;
  /** Ask for `X-Total-Count` — becomes a request header, not a query parameter. */
  totalCount?: boolean;
}

/** Options for `orders.listForLegalEntity`. */
export interface ListLegalEntityOrdersOptions {
  pageNumber?: number;
  pageSize?: number;
  sort?: string;
  saasToken?: string;
  /** A `q` filter — raw DSL string or a built filter for entity "ORDER". */
  q?: QueryFor<"ORDER">;
  /** Ask for `X-Total-Count` — becomes a request header, not a query parameter. */
  totalCount?: boolean;
}

/** Optional fields supported by the order-v2 list endpoint. */
export interface ListMyOrdersOptions {
  pageNumber?: number;
  pageSize?: number;
  status?: OrderStatus;
  legalEntityId?: string;
  siteCode?: string;
  saasToken?: string;
  /** A `q` filter — raw DSL string or a built filter (e.g. mixinQuery for entity "ORDER"). */
  q?: QueryFor<"ORDER">;
  /** Ask for `X-Total-Count` — becomes a request header, not a query parameter. */
  totalCount?: boolean;
}

/** Options for single-order reads (saas-token only). */
export interface GetOrderOptions {
  saasToken?: string;
}

/** Options for status transitions. */
export interface OrderTransitionOptions {
  saasToken?: string;
  comment?: string;
}

/** Options for `salesOrders.update`. */
export interface UpdateSalesOrderOptions {
  /** Forwarded as `?recalculate=`. Omit to use the server default (true). */
  recalculate?: boolean;
}

function setIfDefined<V>(
  q: Record<string, string | number | undefined>,
  key: string,
  value: V | undefined,
): void {
  if (value !== undefined && value !== "") {
    q[key] = value as unknown as string | number;
  }
}

/**
 * Storefront-customer access to Order-v2's customer endpoints.
 *
 * `listMine`/`get` require `order.order_read_own`; transitions require
 * `order.order_manage_own`. All methods accept an optional `saasToken` that
 * is passed as the `saas-token` header (mirrors `checkout.placeOrder`).
 */
export class OrdersService {
  static readonly channel = "orders" as const;
  constructor(private readonly ctx: ClientContext) {}

  private base(): string {
    return `/order-v2/${this.ctx.tenant}/orders`;
  }

  private saasHeader(saasToken: string | undefined): Record<string, string> | undefined {
    return saasToken ? { "saas-token": saasToken } : undefined;
  }

  /** Lists the calling customer's orders. */
  async listMine(
    auth: AuthContext,
    opts: ListMyOrdersOptions = {},
  ): Promise<PaginatedItems<Order>> {
    const pageNumber = opts.pageNumber ?? 1;
    const pageSize = opts.pageSize ?? 50;
    const query: Record<string, string | number | undefined> = {
      pageNumber,
      pageSize,
    };
    setIfDefined(query, "status", opts.status);
    setIfDefined(query, "legalEntityId", opts.legalEntityId);
    setIfDefined(query, "siteCode", opts.siteCode);
    if (opts.q !== undefined) {
      setIfDefined(query, "q", resolveQuery(opts.q, { compoundLogicalQuery: false }));
    }
    const headers = this.saasHeader(opts.saasToken);
    // order-v2 returns a bare JSON array, not a {items,...} envelope — the total
    // lives in the X-Total-Count header, which `requestPage` reads when the
    // caller opts in with `totalCount: true`.
    return requestPage<Order>(
      this.ctx.http,
      {
        method: "GET",
        path: this.base(),
        query,
        auth,
        ...(headers ? { headers } : {}),
      },
      {
        pageNumber,
        pageSize,
        ...(opts.totalCount === undefined ? {} : { totalCount: opts.totalCount }),
      },
    );
  }

  /** Fetches one of the calling customer's orders by id. */
  async get(
    orderId: string,
    auth: AuthContext,
    opts: GetOrderOptions = {},
  ): Promise<Order> {
    const headers = this.saasHeader(opts.saasToken);
    return this.ctx.http.request<Order>({
      method: "GET",
      path: `${this.base()}/${orderId}`,
      auth,
      ...(headers ? { headers } : {}),
    });
  }

  /**
   * The status transitions the customer may trigger on one of their orders
   * (`GET /orders/{orderId}/transitions`) — for example whether it can still be
   * cancelled, before offering {@link cancel}.
   */
  async listTransitions(
    orderId: string,
    auth: AuthContext,
    opts: GetOrderOptions = {},
  ): Promise<Transition[]> {
    const headers = this.saasHeader(opts.saasToken);
    return this.ctx.http.request<Transition[]>({
      method: "GET",
      path: `${this.base()}/${encodeURIComponent(orderId)}/transitions`,
      auth,
      ...(headers ? { headers } : {}),
    });
  }

  /** Transitions an order to a new status. Server enforces legal transitions. */
  async transition(
    orderId: string,
    status: OrderStatus,
    auth: AuthContext,
    opts: OrderTransitionOptions = {},
  ): Promise<void> {
    const body: { status: OrderStatus; comment?: string } = { status };
    if (opts.comment !== undefined) body.comment = opts.comment;
    const headers = this.saasHeader(opts.saasToken);
    await this.ctx.http.request<void>({
      method: "POST",
      path: `${this.base()}/${orderId}/transitions`,
      auth,
      body,
      ...(headers ? { headers } : {}),
    });
  }

  /**
   * Convenience: transitions to `DECLINED` (customer cancel). A customer can
   * decline an order whose status is `CREATED` or `CONFIRMED` (since 2026-12-09;
   * before, only `CREATED`).
   */
  async cancel(
    orderId: string,
    auth: AuthContext,
    opts: { saasToken?: string } = {},
  ): Promise<void> {
    await this.transition(orderId, "DECLINED", auth, opts);
  }

  /**
   * Lists a legal entity's orders (`GET /legal-entity-orders/{legalEntityId}`),
   * wrapped into `PaginatedItems`. B2B storefront view — requires a customer
   * token with access to the legal entity.
   */
  async listForLegalEntity(
    legalEntityId: string,
    auth: AuthContext,
    opts: ListLegalEntityOrdersOptions = {},
  ): Promise<PaginatedItems<SalesOrder>> {
    const pageNumber = opts.pageNumber ?? 1;
    const pageSize = opts.pageSize ?? 50;
    const query: Record<string, string | number | undefined> = { pageNumber, pageSize };
    setIfDefined(query, "sort", opts.sort);
    if (opts.q !== undefined) {
      setIfDefined(query, "q", resolveQuery(opts.q, { compoundLogicalQuery: false }));
    }
    const headers = this.saasHeader(opts.saasToken);
    return requestPage<SalesOrder>(
      this.ctx.http,
      {
        method: "GET",
        path: `/order-v2/${this.ctx.tenant}/legal-entity-orders/${legalEntityId}`,
        query,
        auth,
        ...(headers ? { headers } : {}),
      },
      {
        pageNumber,
        pageSize,
        ...(opts.totalCount === undefined ? {} : { totalCount: opts.totalCount }),
      },
    );
  }

  /**
   * Fetches one order within a legal entity
   * (`GET /legal-entity-orders/{legalEntityId}/{orderId}`).
   */
  async getForLegalEntity(
    legalEntityId: string,
    orderId: string,
    auth: AuthContext,
    opts: { saasToken?: string } = {},
  ): Promise<SalesOrder> {
    const headers = this.saasHeader(opts.saasToken);
    return this.ctx.http.request<SalesOrder>({
      method: "GET",
      path: `/order-v2/${this.ctx.tenant}/legal-entity-orders/${legalEntityId}/${orderId}`,
      auth,
      ...(headers ? { headers } : {}),
    });
  }
}

/**
 * Backend / service-account access to the merchant-facing
 * `/salesorders/{id}` resource. Requires `order.order_read` (read) /
 * `order.order_manage` (update) scopes on a service token.
 *
 * The full admin list + filter surface is deferred to a follow-up
 * sub-spec. This service ships only single-resource read + patch — the
 * common backend use case (e.g. mixin updates after fulfilment).
 */
export class SalesOrdersService {
  static readonly channel = "sales-orders" as const;
  constructor(private readonly ctx: ClientContext) {}

  private base(): string {
    return `/order-v2/${this.ctx.tenant}/salesorders`;
  }

  /** Fetches a single sales-order by id. */
  async get(orderId: string, auth: AuthContext): Promise<Order> {
    return this.ctx.http.request<Order>({
      method: "GET",
      path: `${this.base()}/${orderId}`,
      auth,
    });
  }

  /**
   * Patches an existing order (status, mixins, customAttributes, metadata).
   * Resolves on the `204`, which carries no body — read the order back with
   * {@link get} for its new state.
   */
  async update(
    orderId: string,
    patch: SalesOrderPatch,
    auth: AuthContext,
    opts: UpdateSalesOrderOptions = {},
  ): Promise<void> {
    const query: Record<string, string> = {};
    if (opts.recalculate === false) query.recalculate = "false";
    await this.ctx.http.request<void>({
      method: "PATCH",
      path: `${this.base()}/${orderId}`,
      auth,
      ...(Object.keys(query).length > 0 ? { query } : {}),
      body: patch,
    });
  }

  /** Lists tenant sales-orders (`GET /salesorders`), wrapped into `PaginatedItems`. */
  async list(auth: AuthContext, opts: ListSalesOrdersOptions = {}): Promise<PaginatedItems<SalesOrder>> {
    const pageNumber = opts.pageNumber ?? 1;
    const pageSize = opts.pageSize ?? 50;
    const query: Record<string, string | number | undefined> = { pageNumber, pageSize };
    setIfDefined(query, "sort", opts.sort);
    setIfDefined(query, "fields", opts.fields);
    if (opts.q !== undefined) {
      setIfDefined(query, "q", resolveQuery(opts.q, { compoundLogicalQuery: false }));
    }
    return requestPage<SalesOrder>(
      this.ctx.http,
      {
        method: "GET",
        path: this.base(),
        query,
        auth,
      },
      {
        pageNumber,
        pageSize,
        ...(opts.totalCount === undefined ? {} : { totalCount: opts.totalCount }),
      },
    );
  }

  /** Searches tenant sales-orders (`POST /salesorders/search`, body carries the `q` filter). */
  async search(
    query: SalesOrderSearchInput,
    auth: AuthContext,
    opts: { pageNumber?: number; pageSize?: number; sort?: string; fields?: string } = {},
  ): Promise<SalesOrder[]> {
    const q: Record<string, string | number | undefined> = {};
    setIfDefined(q, "pageNumber", opts.pageNumber);
    setIfDefined(q, "pageSize", opts.pageSize);
    setIfDefined(q, "sort", opts.sort);
    setIfDefined(q, "fields", opts.fields);
    return this.ctx.http.request<SalesOrder[]>({
      method: "POST",
      path: `${this.base()}/search`,
      ...(Object.keys(q).length > 0 ? { query: q } : {}),
      body: query,
      idempotent: true, // pure read over POST — safe to replay on 5xx/429
      auth,
    });
  }

  /** Creates a sales-order as an employee (`POST /salesorders`). Returns the created resource location. */
  async create(input: SalesOrderCreateInput, auth: AuthContext): Promise<SalesOrderCreated> {
    return this.ctx.http.request<SalesOrderCreated>({
      method: "POST",
      path: this.base(),
      auth,
      body: input,
    });
  }

  /**
   * Full-replaces a sales-order (`PUT /salesorders/{orderId}`, body `OrderUpdateDto`).
   * The endpoint returns 204, so the order is re-fetched (direct GET) and returned.
   * Note: `update` on this class is the PATCH (partial); `replace` is the PUT (full).
   */
  async replace(orderId: string, input: SalesOrderReplaceInput, auth: AuthContext): Promise<SalesOrder> {
    await this.ctx.http.request<void>({
      method: "PUT",
      path: `${this.base()}/${orderId}`,
      auth,
      body: input,
    });
    return this.ctx.http.request<SalesOrder>({
      method: "GET",
      path: `${this.base()}/${orderId}`,
      auth,
    });
  }

  /** Deletes a sales-order (`DELETE /salesorders/{orderId}`). */
  async delete(orderId: string, auth: AuthContext): Promise<void> {
    await this.ctx.http.request<void>({
      method: "DELETE",
      path: `${this.base()}/${orderId}`,
      auth,
    });
  }

  /** Lists the available transitions for a sales-order (`GET /salesorders/{orderId}/transitions`). */
  async listTransitions(orderId: string, auth: AuthContext): Promise<Transition[]> {
    return this.ctx.http.request<Transition[]>({
      method: "GET",
      path: `${this.base()}/${orderId}/transitions`,
      auth,
    });
  }

  /**
   * Transitions a sales-order to a new status (`POST /salesorders/{orderId}/transitions`).
   * Only a transition available for the current status is accepted —
   * `IN_CHECKOUT` → `CREATED`/`DECLINED`, `CREATED` → `CONFIRMED`/`DECLINED`,
   * `CONFIRMED` → `SHIPPED`/`COMPLETED`/`DECLINED` (with or without shipment
   * data), `SHIPPED` → `COMPLETED`; `COMPLETED` and `DECLINED` are terminal.
   * Sending the current status changes nothing and answers `204`; any other
   * status answers `403`. {@link listTransitions} returns the available ones.
   */
  async transition(orderId: string, input: Transition, auth: AuthContext): Promise<void> {
    await this.ctx.http.request<void>({
      method: "POST",
      path: `${this.base()}/${orderId}/transitions`,
      auth,
      body: input,
    });
  }

  /** Lists the historical transitions of a sales-order (`GET /salesorders/{orderId}/historical-transitions`). */
  async listHistoricalTransitions(orderId: string, auth: AuthContext): Promise<SalesOrderHistoricalTransitions> {
    return this.ctx.http.request<SalesOrderHistoricalTransitions>({
      method: "GET",
      path: `${this.base()}/${orderId}/historical-transitions`,
      auth,
    });
  }

  /** Calculates order-entry totals for a sales-order (`POST /salesorders/{orderId}/calculations`). */
  async calculate(orderId: string, input: SalesOrderCalculationInput, auth: AuthContext): Promise<unknown> {
    return this.ctx.http.request<unknown>({
      method: "POST",
      path: `${this.base()}/${orderId}/calculations`,
      auth,
      body: input,
    });
  }

  /** Updates a sales-order's entries (`POST /salesorders/{orderId}/entries`). Returns the updated order. */
  async updateEntries(orderId: string, input: SalesOrderEntriesInput, auth: AuthContext): Promise<SalesOrder> {
    return this.ctx.http.request<SalesOrder>({
      method: "POST",
      path: `${this.base()}/${orderId}/entries`,
      auth,
      body: input,
    });
  }

  /** Splits a sales-order (`POST /salesorders/{orderId}/split`). */
  async split(orderId: string, input: SalesOrderSplitInput, auth: AuthContext): Promise<SalesOrderSplitResult> {
    return this.ctx.http.request<SalesOrderSplitResult>({
      method: "POST",
      path: `${this.base()}/${orderId}/split`,
      auth,
      body: input,
    });
  }
}
