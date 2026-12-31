export {
  EmporixError, EmporixAuthError, EmporixForbiddenError, EmporixNotFoundError,
  EmporixValidationError, EmporixConflictError, EmporixServerError, EmporixInsufficientScopeError,
  EmporixTimeoutError, EmporixNetworkError, errorFromResponse,
} from "./core/errors";
export { validateConfig, DEFAULT_HOST } from "./core/config";
export type {
  EmporixConfig, ResolvedConfig, ServiceCredentials, StorefrontCredentials,
  EmporixProxyConfig, ResolvedProxyConfig, EmporixUnauthorizedInfo,
} from "./core/config";
// Proxy (BFF) mode: the storage view the framework bindings share.
export {
  PROXY_CUSTOMER_TOKEN,
  createProxyModeTokenProvider,
  createProxySessionStorage,
} from "./core/proxy";
export type { ProxySessionStorage } from "./core/proxy";
export {
  LEVEL, LevelResolver, createConsoleLogger, createNoopLogger, redact,
} from "./core/logger";
export type {
  LogLevel, Logger, LogFields, LoggerConfig, LoggerObjectConfig, ServiceName,
} from "./core/logger";
export { auth, resolveToken, DefaultTokenProvider, CustomerRefreshRegistry } from "./core/auth";
export type {
  AuthKind,
  AuthContext,
  AnonymousSession,
  TokenProvider,
  AnonymousSessionStore,
  StoredAnonymousSession,
  CustomerTokenRefresher,
} from "./core/auth";
export { STORAGE_KEYS } from "./core/session-keys";
export type { EmporixStorageKey } from "./core/session-keys";
export {
  createCookieBackedStorage,
  createServerStorage,
  parseAnonymousSession,
  serverAuth,
} from "./core/session-storage";
export type {
  CookieIo,
  EmporixStorage,
  PersistedAnonymousSession,
  ServerCookieJar,
  TokenStorage,
} from "./core/session-storage";
// The browser backends of the same contract. Named factories plus
// `sideEffects: false`, so a Node consumer bundles none of them.
export {
  createListenerSet,
  createMemoryStorage,
  createLocalStorage,
  createLocalStorageStorage,
  createSessionStorage,
  createCookieStorage,
  fromWebStorage,
} from "./core/browser-storage";
// The cache-key shape and the customer-session store: shared by every framework
// binding, so neither can live in one of them.
export { emporixKey, siteMeta } from "./core/query-keys";
export type { SiteFields } from "./core/query-keys";
export { getCustomerSessionStore } from "./core/customer-session-store";
export type {
  CustomerSessionState,
  CustomerSessionStore,
} from "./core/customer-session-store";
export { HttpClient } from "./core/http";
export type { RequestOptions, HttpClientOptions, HttpResult } from "./core/http";
export type { SearchPaging } from "./core/search";
export { EmporixClient } from "./client";
export { createEmporixClient } from "./create-emporix-client";
export type { ServiceClass } from "./create-emporix-client";
export { createCore } from "./core/create-core";
export type { EmporixCore } from "./core/create-core";
export type { ClientContext, PaginatedItems } from "./core/context";
export { iterateAll } from "./core/context";
export { resolveQuery } from "./core/query";
export type { QueryFor, BuiltQuery, QueryCapability } from "./core/query";
export { productIdFromYrn, productYrn } from "./core/yrn";
export { CustomerService } from "./services/customer";
export type {
  Customer,
  CustomerSession,
  Address,
  CustomerSignupInput,
  LoginInput,
  CustomerUpdateInput,
  PasswordChangeInput,
  PasswordResetRequestInput,
  PasswordResetConfirmInput,
  AddressCreateInput,
  AddressUpdateInput,
  ChangeEmailInput,
  ConfirmEmailChangeInput,
  ResendActivationInput,
  CustomerTokenValidation,
} from "./services/customer";
export { ProductService } from "./services/product";
export type {
  Product,
  ProductVariant,
  Media,
  ProductCreateInput,
  ProductUpdateInput,
  ProductPatchInput,
  ProductCreated,
  ProductBulkCreateInput,
  ProductBulkUpdateInput,
  ProductBulkPatchInput,
  ProductBulkResult,
  ProductRecalculationInput,
  ProductRecalculationResult,
  ProductRecalculationJob,
  ProductRecalculationJobStatus,
  ProductTemplate,
  ProductTemplateCreateInput,
  ProductTemplateUpdateInput,
  ProductTemplateCreated,
  ProductWriteOptions,
} from "./services/product";
export { CategoryService } from "./services/category";
export type {
  Category,
  CategoryNode,
  CategoryCreateInput,
  CategoryUpdateInput,
  CategoryPatchInput,
  CategoryCreated,
  CategoryTreeSearchInput,
  CategoryTreeListParams,
  CategoryAssignment,
  CategoryAssignmentInput,
  CategoryAssignmentBulkInput,
  CategoryAssignmentRefBulkInput,
  CategoryAssignmentBulkResult,
  CategoryAssignmentCreated,
  CategoryAssignmentRefBulkDeleteInput,
  CategoryBulkCreateInput,
  CategoryBulkPatchInput,
  CategoryBulkResult,
  CategoryWriteOptions,
} from "./services/category";
export { CartService } from "./services/cart";
export type {
  Cart,
  CartCreated,
  CartAddress,
  CreateCartInput,
  CartItemInput,
  CartItemUpdate,
  CartValidationResult,
  CartItem,
  CartItemsBatchUpdateInput,
  CartItemsBatchUpdateResult,
  CartItemBatchEntry,
  CartItemsBatchResponse,
  CartSearchInput,
  CartSummary,
  CartUpdateInput,
  CartDiscount,
  CartDeliveryRestrictions,
  CartDiscountInput,
  CartCommandBodies,
  CartCommand,
  CartExecuteOptions,
  CartExecuteResult,
  CartCommandResult,
} from "./services/cart";
export { CheckoutService } from "./services/checkout";
export type {
  CheckoutInput,
  QuoteCheckoutInput,
  CheckoutResult,
  CheckoutOptions,
} from "./services/checkout";
export { PaymentGatewayService } from "./services/payment";
export type {
  PaymentMode,
  AuthorizePaymentInput,
  AuthorizePaymentResult,
  InitializePaymentInput,
  InitializePaymentResult,
  PaymentModeConfig,
  PaymentModeCreateInput,
  PaymentModeUpdateInput,
  PaymentTransaction,
  PaymentAuthorizeResult,
  PaymentCaptureInput,
  PaymentRefundInput,
  PaymentActionResult,
  PaymentCaptureResult,
} from "./services/payment";
export { PriceService } from "./services/price";
export type {
  PriceMatch,
  PriceMatchItemRef,
  PriceMatchByContextInput,
  PriceMatchInput,
  MatchByContextChunkedOptions,
  Price,
  PriceCreateInput,
  PriceModel,
  PriceModelInput,
  PriceList,
  PriceListInput,
  PriceListUpdateInput,
  PriceListPrice,
  PriceListPriceInput,
  PriceListPriceUpdateInput,
  PriceBulkResult,
  PriceReadOptions,
} from "./services/price";
export { MediaService } from "./services/media";
export type {
  Asset,
  AssetCreateBlobInput,
  AssetCreateLinkInput,
  AssetUpdateInput,
  AssetUpdateBlobInput,
  AssetUpdateLinkInput,
  AssetRefId,
  AssetPatch,
  AssetBulkCreateInput,
  AssetBulkOptions,
  AssetBulkPatchItem,
  AssetBulkRemoveInput,
  AssetBulkResult,
  AssetDownloadUrl,
  AssetDownloadUrlQuery,
  AssetUploadSession,
  AssetUploadSessionInput,
  DownloadResult,
  ListAssetsQuery,
} from "./services/media";
export { SegmentService } from "./services/segment";
export type {
  Segment,
  SegmentItem,
  SegmentCategoryTree,
  SegmentCategoryTreeNode,
  SegmentServiceDeps,
  SegmentInput,
  SegmentUpdateInput,
  SegmentPatchInput,
  SegmentSearchQuery,
  SegmentMatchInput,
  SegmentBulkItem,
  SegmentBulkResult,
  SegmentCustomerInput,
  SegmentCustomerBulkInput,
  SegmentCustomer,
  SegmentItemInput,
  SegmentItemBulkInput,
  SegmentAssignmentBulkResult,
  SegmentGroup,
  SegmentGroupInput,
} from "./services/segment";
export { SiteService } from "./services/site";
export type {
  Site,
  SiteInput,
  SiteCreated,
  SiteMixin,
  SiteMixins,
  SiteMixinCreated,
  SiteAddress,
  SiteHomeBase,
} from "./services/site";
export { InvoiceService } from "./services/invoice";
export type { InvoiceJobDraft, InvoiceJobCreated, InvoiceJob } from "./services/invoice";
export { QuoteService } from "./services/quote";
export type {
  Quote,
  QuoteDraft,
  QuoteCreated,
  QuoteUpdate,
  QuoteHistory,
  ListQuotesQuery,
  QuoteReason,
  QuoteReasonDraft,
  QuoteReasonUpdate,
  QuoteReasonCreated,
  ListQuoteReasonsQuery,
  QuoteReasonsResource,
} from "./services/quote";
export { SessionContextService } from "./services/session-context";
export type {
  SessionContext,
  SessionContextData,
  SessionContextPatch,
  SessionAttributeInput,
} from "./services/session-context";
export { IamService } from "./services/iam";
export type {
  IamUser,
  IamUserDetail,
  IamUserCreate,
  IamUserUpdate,
  IamUserScopes,
  IamUserCreated,
  IamGroup,
  IamGroupCreate,
  IamGroupUpdate,
  IamGroupCreated,
  IamCustomInstanceRestriction,
  IamCustomInstanceRestrictionCondition,
  IamGroupMemberInput,
  IamGroupMemberCreated,
  IamAccessControl,
  IamAccessControlUpsert,
  IamAccessControlCreated,
  IamScope,
  IamScopeUpsert,
  IamScopeCreated,
} from "./services/iam";
export * from "./companies";
export * from "./contacts";
export * from "./locations";
export * from "./customer-groups";
export * from "./orders";
export * from "./availability";
export * from "./tenant-config";
export * from "./client-config";
export * from "./shopping-list";
export * from "./ai-rag-indexer";
export * from "./sequential-id";
export * from "./fee";
export * from "./webhook";
export * from "./schema";
export * from "./ai";
export * from "./tax";
export * from "./coupon";
export * from "./reward-points";
export * from "./brand";
export * from "./label";
export * from "./country";
export * from "./currency";
export * from "./shipping";
export * from "./returns";
export * from "./indexing";
export * from "./search";
export * from "./imports";
export * from "./audit-log";
export * from "./unit-handling";
export * from "./catalog";
export * from "./vendor";
export * from "./customer-admin";
export * from "./approval";
export * from "./cloud-functions";
