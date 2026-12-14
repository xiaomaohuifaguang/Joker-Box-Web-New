// 收藏网站相关类型（对应 GET /website/group 接口）。

export interface Website {
  /** 主键 ID */
  id?: number;
  /** 分组名称（与所属分组一致） */
  groupName: string;
  /** 地址 */
  url: string;
  /** 标题 */
  title: string;
  /** 简介 */
  description: string;
  /** 创建时间（yyyy-MM-dd HH:mm:ss） */
  createTime?: string;
  /** 更新时间（yyyy-MM-dd HH:mm:ss） */
  updateTime?: string;
}

export interface WebsiteGroup {
  /** 组名称 */
  groupName: string;
  /** 组内网站 */
  child: Website[];
}
