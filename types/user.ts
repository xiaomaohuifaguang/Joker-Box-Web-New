// 当前登录用户信息（对应后端 GET /auth/userInfo 返回的 data）。
// authPaths 为权限路径（路由地址），后端仍返回；前端守卫已改用菜单树，不再读取。

export interface Role {
  /** 角色 id */
  id?: number;
  /** 角色名称 */
  name: string;
  /** 后台管理权限（"1" 是 / "0" 否） */
  admin?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

// 动态人员选择器返回的用户（/user/selectorUserWithInfo、/user/selectorInitByIds、/user/selectorByScope）。
export interface SelectorUser {
  /** 用户id */
  id: number;
  /** 用户名 */
  username: string;
  /** 昵称 */
  nickname: string;
  /** 所属机构 ID 列表 */
  orgIds?: number[];
  /** 所属机构完整路径名称列表 */
  orgNames?: string[];
  /** 是否已删除（兜底回显标记） */
  deleted?: boolean;
}

// 按部门/角色/关键字范围筛选人员入参（POST /user/selectorByScope）。
export interface UserScopeSelectorParam {
  orgIds?: number[];
  includeSubOrg?: boolean;
  roleIds?: number[];
  currentUserOrgOnly?: boolean;
  search?: string;
  limit?: number;
}

export interface UserOrg {
  /** 机构 id */
  id?: number;
  /** 父级机构 id */
  parentId?: number;
  /** 父级机构名称 */
  parentName?: string;
  /** 机构名称 */
  name: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

export interface User {
  /** 用户 id */
  userId: number;
  /** 用户名 */
  username: string;
  /** 昵称 */
  nickname: string;
  /** 角色 */
  roles: Role[];
  /** 机构 */
  orgs: UserOrg[];
  /** 是否管理员 */
  admin: boolean;
  /** 性别（后端默认 "未知"） */
  sex: string;
  /** 邮箱 */
  mail: string;
  /** 手机号 */
  phone: string;
  /** 权限路径（路由地址），控制导航菜单显示 */
  authPaths: string[];
}
