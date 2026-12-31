import type {
  UserResponse,
  UserExtendedResponse,
  UserCreateRequest,
  UserUpdateRequest,
  UserScopesResponse,
  UserIdResponse,
  GroupsQueryDocument,
  GroupCreateRequest,
  GroupUpdateRequest,
  GroupIdResponse,
  CustomInstanceRestriction,
  CustomInstanceRestrictionCondition,
  AssignmentCreateRequest,
  AssignmentIdResponse,
  AccessControlQueryDocument,
  AccessControlUpsertRequest,
  AccessControlIdResponse,
  CustomScopeQueryDocument,
  CustomScopeUpsertRequest,
  CustomScopeIdResponse,
} from "../generated/iam";

/** A user as returned by IAM (list item / summary). */
export type IamUser = UserResponse;
/** A user with its group memberships (single-user GET). */
export type IamUserDetail = UserExtendedResponse;
export type IamUserCreate = UserCreateRequest;
export type IamUserUpdate = UserUpdateRequest;
export type IamUserScopes = UserScopesResponse;
export type IamUserCreated = UserIdResponse;

/**
 * A user group. `customInstanceRestrictions` is missing when the group has
 * none, and also when the request was authorized only by `iam.group_read_own`.
 */
export type IamGroup = GroupsQueryDocument;
/**
 * Body of `iam.groups.create`. `customInstanceRestrictions` cannot be combined
 * with `b2b.legalEntityId` (`400`).
 */
export type IamGroupCreate = GroupCreateRequest;
/**
 * Body of `iam.groups.update` (full `PUT`). `customInstanceRestrictions` has
 * three-way semantics: missing or `null` keeps the stored restrictions, `[]`
 * removes them all, a non-empty list replaces them. Predefined groups
 * (`CUSTOMER`, `BO_USER`, `BO_MANAGER`, `BO_ADMIN`, `SUPPORT_USER`) and groups
 * with `b2b.legalEntityId` cannot carry restrictions; to add a legal entity to a
 * restricted group, send `customInstanceRestrictions: []` in the same request.
 */
export type IamGroupUpdate = GroupUpdateRequest;
export type IamGroupCreated = GroupIdResponse;
/**
 * Limits which custom instances of one custom entity `type` the group's members
 * can view and manage. A restriction only narrows access the group already
 * grants through a `custom.{type}_*` or `schema.custominstance_*` scope; it
 * never grants access itself. `anyOf` holds up to 10 alternative condition
 * sets, each `allOf` up to 10 conditions. Each type may appear once per group.
 */
export type IamCustomInstanceRestriction = CustomInstanceRestriction;
/**
 * One condition of an {@link IamCustomInstanceRestriction}: a text attribute
 * under `mixins.{mixinKey}.{attributeKey}` compared case-insensitively with
 * fixed values (`in`) or with `CURRENT_USER` / `THIS_GROUP` (`is`) — exactly
 * one of the two. Numbers, localized texts and missing attributes never match.
 */
export type IamCustomInstanceRestrictionCondition = CustomInstanceRestrictionCondition;
/** Body to add/assign a user to a group. */
export type IamGroupMemberInput = AssignmentCreateRequest;
export type IamGroupMemberCreated = AssignmentIdResponse;

export type IamAccessControl = AccessControlQueryDocument;
export type IamAccessControlUpsert = AccessControlUpsertRequest;
export type IamAccessControlCreated = AccessControlIdResponse;

export type IamScope = CustomScopeQueryDocument;
export type IamScopeUpsert = CustomScopeUpsertRequest;
export type IamScopeCreated = CustomScopeIdResponse;
