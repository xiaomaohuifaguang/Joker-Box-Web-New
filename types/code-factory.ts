// 代码工厂（/console/code-factory）类型，对应 /rapidDevelopment/* 接口。

/** 代码生成请求体（POST /rapidDevelopment/generate 与 /downloadZip 共用）。 */
export interface CodeGenRequest {
  /** 数据库表名（如 cat_website） */
  tableName: string;
  /** 目标服务模块目录名（默认 cat-service-simple） */
  serviceModule?: string;
  /** 目标服务根包名（默认 com.cat.simple） */
  basePackage?: string;
  /** 业务域子包名（留空时自动取表名去 cat_ 前缀转小写） */
  domainName?: string;
  /** 是否一并生成后端 Service 与 WebMvc 单元测试骨架（默认 true） */
  includeTests?: boolean;
  /** 是否包含前端模板（默认 true） */
  includeFrontend?: boolean;
}

/** 代码侧分类（后端 / 前端目录树）。 */
export type CodeGenSide = "backend" | "frontend";

/** 目录树节点类型。 */
export type GeneratedTreeNodeType = "dir" | "file";

/** 代码生成目录树节点视图对象（GeneratedTreeNodeVO）。 */
export interface GeneratedTreeNode {
  /** 节点展示名称（纯中间单子目录已自动折叠，如 java/com/cat/simple/website） */
  name: string;
  /** 相对于仓库根的完整真实路径（唯一 key） */
  path: string;
  /** 节点类型（dir / file） */
  type: GeneratedTreeNodeType;
  /** 代码语言标识（仅 file 节点有值：java / xml / markdown / ts / tsx） */
  language?: string | null;
  /** 渲染后的完整文件内容（仅 file 节点有值） */
  content?: string | null;
  /** 子节点列表（仅 dir 节点有值；同级目录在前、文件在后按名称排序） */
  children?: GeneratedTreeNode[] | null;
}

/** 代码生成预览总览视图对象（CodeGenPreviewVO）。 */
export interface CodeGenPreview {
  /** 源数据库表名 */
  tableName: string;
  /** 表注释 */
  tableComment?: string;
  /** 目标业务域包名 */
  domainPackage?: string;
  /** 生成的实体大驼峰前缀（如 Website） */
  entityName?: string;
  /** 生成清单与接入说明（Markdown 格式） */
  readme?: string;
  /** 生成文件总数 */
  fileCount?: number;
  /** 后端代码目录树（含业务分层、域 README 与可选单测，已自动折叠纯中间空目录） */
  backendTree: GeneratedTreeNode[];
  /** 前端代码目录树（预留扩展，当前未接入前端模板时返回空数组） */
  frontendTree: GeneratedTreeNode[];
}

/** 数据库表摘要视图对象（GET /rapidDevelopment/tables 返回项）。 */
export interface TableSummary {
  tableName: string;
  tableComment?: string;
  createTime?: string;
}
