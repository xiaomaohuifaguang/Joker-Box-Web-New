import type { ApiPathSaveServer } from "./permission";

// 角色管理相关类型（对应 /role/* 接口）。
// 角色是权限包：用户绑定归 user-manager；这里管角色的 API 兜底权限 + 权限节点集合（分前后台合并保存）。

/** 角色（/role/queryPage records 元素 / /role/info data）。
 *  区别于 types/user.ts 的 Role（当前登录用户的精简角色 {name}），这里是后台管理的完整角色记录。 */
export interface RoleRecord {
  /** 角色 id */
  id: number;
  /** 角色名称 */
  name: string;
  /** 是否后台管理权限："1" 是 / "0" 否 */
  admin: string;
  /** 是否系统内置角色（内置角色禁止删除） */
  builtIn?: boolean;
  /** 权限配置是否只读（系统全权限角色置灰权限/API/admin 开关，仅允许改名） */
  permissionReadonly?: boolean;
  /** yyyy-MM-dd HH:mm:ss */
  createTime: string;
  /** yyyy-MM-dd HH:mm:ss */
  updateTime: string;
}

/** /role/queryPage body。 */
export interface RolePageParam {
  search?: string;
  current: number;
  size: number;
}

/** /role/save body。permissionIds = 前后台选中权限节点 id 合并成一个 list。 */
export interface RoleSavePayload {
  role: { id: number; name: string; admin: string };
  apiPathTree: ApiPathSaveServer[];
  permissionIds: number[];
}
