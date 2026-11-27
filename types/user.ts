// 当前登录用户信息（对应后端 POST /auth/userInfo 返回的 data）。
// authPaths 为权限路径（路由地址），后端仍返回；前端守卫已改用菜单树，不再读取。

export interface Role {
  /** 角色名称 */
  name: string;
}

// 动态人员选择器返回的用户（/user/selectorUserWithInfo、/user/selectorInitByIds）。
export interface SelectorUser {
  /** 用户id */
  id: number;
  /** 用户名 */
  username: string;
  /** 昵称 */
  nickname: string;
}

export interface UserOrg {
  /** 机构名称 */
  name: string;
}

export interface User {
  /** 用户 id */
  userId: string;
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
  /** 手机号（Java Long，JS number） */
  phone: number;
  /** 权限路径（路由地址），控制导航菜单显示 */
  authPaths: string[];
}
