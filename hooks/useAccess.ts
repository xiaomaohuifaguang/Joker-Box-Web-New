"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { getMyAccess } from "@/lib/api/permission";
import { getToken } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import { useMounted } from "@/hooks/useMounted";
import type { PermissionRoute, PermissionScope, UserAccess } from "@/types";

// 模块级访问权限快照外部存储：按 `${scope}:${token ?? "anon"}` 隔离，多消费者共享单一真相源与并发去重。
// - freshCache：当前有效的快照（invalidateAccessCache 清空对应端）；
// - displayCache：同身份 SWR 兜底快照（主动失效期间保留旧值，防 <RequireAdmin> 在编辑保存时短暂卸载当前页；
//   切账号/登出/换 scope 时 identityKey 变化，新 key 无旧缓存，立即切换）；
// - failedFetchKeys：记录失败请求（按 `${identityKey}@${invalidationVersion}`），失败不入 cache，允许下次挂载重试。
const freshCache = new Map<string, UserAccess>();
const displayCache = new Map<string, UserAccess>();
const failedFetchKeys = new Set<string>();
const pending = new Map<string, Promise<void>>();
let invalidationVersion = 0;
let storeTick = 0;
const listeners = new Set<() => void>();

const EMPTY_ROUTES: PermissionRoute[] = [];
const EMPTY_CODES: string[] = [];

function emitStoreChange(): void {
  storeTick += 1;
  for (const cb of listeners) cb();
}

function subscribeStore(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getStoreTick(): number {
  return storeTick;
}

/** 失效权限快照缓存（传 scope 仅清该端，不传清全端）并通知在线订阅方后台重拉。 */
export function invalidateAccessCache(scope?: PermissionScope): void {
  if (scope) {
    const prefix = `${scope}:`;
    for (const k of freshCache.keys()) {
      if (k.startsWith(prefix)) freshCache.delete(k);
    }
  } else {
    freshCache.clear();
  }
  invalidationVersion += 1;
  emitStoreChange();
}

function ensureAccessLoaded(
  identityKey: string,
  scope: PermissionScope,
  reqVersion: number,
): void {
  if (freshCache.has(identityKey)) return;
  const reqKey = `${identityKey}@${reqVersion}`;
  if (pending.has(reqKey)) return;

  failedFetchKeys.delete(reqKey);
  const p = getMyAccess(scope)
    .then((data) => {
      pending.delete(reqKey);
      // 仅当版本号未再递增时写入缓存，避免慢请求覆盖新失效后的快照。
      if (reqVersion === invalidationVersion) {
        freshCache.set(identityKey, data);
        displayCache.set(identityKey, data);
        failedFetchKeys.delete(reqKey);
        emitStoreChange();
      }
    })
    .catch(() => {
      pending.delete(reqKey);
      if (reqVersion === invalidationVersion) {
        failedFetchKeys.add(reqKey);
        emitStoreChange();
      }
    });
  pending.set(reqKey, p);
}

/** 纯操作权限判断工具（前端零超管特判，严格消费后端 actionCodes）。 */
export function hasPerm(
  actionCodes: readonly string[] | ReadonlySet<string>,
  code: string,
): boolean {
  if (!code) return false;
  return Array.isArray(actionCodes)
    ? actionCodes.includes(code)
    : (actionCodes as ReadonlySet<string>).has(code);
}

export function hasAnyPerm(
  actionCodes: readonly string[] | ReadonlySet<string>,
  codes: readonly string[],
): boolean {
  if (codes.length === 0) return false;
  return codes.some((c) => hasPerm(actionCodes, c));
}

export function hasAllPerms(
  actionCodes: readonly string[] | ReadonlySet<string>,
  codes: readonly string[],
): boolean {
  if (codes.length === 0) return false;
  return codes.every((c) => hasPerm(actionCodes, c));
}

// 获取当前用户在指定 scope（ADMIN / FRONT）的访问权限快照（menus / routes / actionCodes）。
export function useAccess(scope: PermissionScope) {
  const mounted = useMounted();
  const { authenticated } = useAuth();
  // 订阅模块级外部存储变化：所有消费者同帧读取同一份快照，杜绝 invalidate 后不同步竞态。
  useSyncExternalStore(subscribeStore, getStoreTick, () => 0);

  // token 仅在客户端存在：首帧按 anon 计算 key，保证水合一致。
  const token = mounted && authenticated ? getToken() : null;
  const identityKey = `${scope}:${token ?? "anon"}`;
  const reqVersion = invalidationVersion;
  const fetchKey = `${identityKey}@${reqVersion}`;

  const access = mounted
    ? (freshCache.get(identityKey) ?? displayCache.get(identityKey) ?? null)
    : null;
  const error = mounted && access === null && failedFetchKeys.has(fetchKey);

  useEffect(() => {
    if (!mounted || freshCache.has(identityKey)) return;
    ensureAccessLoaded(identityKey, scope, reqVersion);
  }, [mounted, identityKey, scope, reqVersion]);

  const routes = access?.routes ?? EMPTY_ROUTES;
  const actionCodes = access?.actionCodes ?? EMPTY_CODES;
  const actionSet = useMemo(() => new Set(actionCodes), [actionCodes]);

  const boundHasPerm = useMemo(
    () => (code: string) => hasPerm(actionSet, code),
    [actionSet],
  );
  const boundHasAnyPerm = useMemo(
    () => (codes: readonly string[]) => hasAnyPerm(actionSet, codes),
    [actionSet],
  );
  const boundHasAllPerms = useMemo(
    () => (codes: readonly string[]) => hasAllPerms(actionSet, codes),
    [actionSet],
  );

  return {
    access,
    menus: access?.menus ?? null,
    routes,
    actionCodes,
    loading: access === null && !error,
    error,
    hasPerm: boundHasPerm,
    hasAnyPerm: boundHasAnyPerm,
    hasAllPerms: boundHasAllPerms,
  };
}
