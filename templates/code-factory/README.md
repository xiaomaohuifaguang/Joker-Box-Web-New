# templates/code-factory — 代码生成器前端模板镜像

本目录存放后端代码生成器（`rapiddev`）的 **前端 FreeMarker 模板镜像**（`frontend/*.ftl`），用于生成后台标准增删改查页面。

## 维护与同步约定

- **何时需要修改模板**：纯配色/圆角/阴影等主题 token 变更会通过 shadcn/ui 自动生效，**无需改模板**；当后台 CRUD 页面结构、共享组件 Props（`DataPagination`、`TableEmptyRow`、`Dialog`/`AlertDialog` 等）、数据层/Hook 约定或 React/ESLint 规则发生变化时，同步更新 `frontend/*.ftl`。
- **同步给后端**：修改后将 `frontend/*.ftl` 整目录交给后端覆盖 `rapiddev/frontend/` 即可（前端仓库内仅作镜像维护，不参与 Next.js / TypeScript / ESLint 构建）。
- **打包路径**：模板内部 import 一律写 `@/*`（无 `frontend/` 前缀），后端打包 ZIP 时统一拼接 `frontend/` 前缀，并由 `GEN-GUIDE.md` 提示手动向 `types/index.ts` 追加 `export * from "./${kebabName}";` 及在「菜单管理」注册 `/console/${kebabName}`。

## 模板文件清单

| 模板文件 | 生成目标路径（仓库根相对） | 职责 |
|---|---|---|
| `frontend/types.ts.ftl` | `types/${kebabName}.ts` | 实体 VO / 分页参数 / 新增与修改 Payload 类型 |
| `frontend/api.ts.ftl` | `lib/api/${entityVarName}.ts` | 5 个标准 CRUD 接口（`queryPage` / `GET info` / `add` / `update` / `POST query remove`） |
| `frontend/use-page.ts.ftl` | `hooks/use${entityName}Page.ts` | 分页查询 Hook（render 期 `prevKey` 重置 loading） |
| `frontend/form-dialog.tsx.ftl` | `app/console/${kebabName}/_components/${entityName}FormDialog.tsx` | 新增/编辑弹窗（基于 `ObsidianDialogContent`，含 `GET info` 回填 + 失败重试 + 敏感列留空不改） |
| `frontend/page.tsx.ftl` | `app/console/${kebabName}/page.tsx` | 后台列表页（基于 `ConsolePageHeader` 动态菜单标题 + `ConsoleTableCard` + `DataPagination` + `ObsidianConfirmDialog`） |

## 依赖的后台共享原语
模板生成的页面依赖 `components/console/` 下的四个原语：`ConsolePageHeader`、`ConsoleTableCard`、`ObsidianDialogContent`、`ObsidianConfirmDialog`（以及 `hooks/useActiveMenu.ts`）。覆盖后端模板前，请确保目标前端仓库已合入该目录。

## FreeMarker 常用上下文速查（`CodeGenContext`）

- **顶层变量**：`tableName`、`tableComment`、`entityName`（`CodeTable`）、`entityVarName`（`codeTable`）、`domainPackage`（`codetable`）、`kebabName`（`code-table`）、`routePath`（`/codeTable`）、`primaryKey`、`displayTitleField`、`hasLogicDelete`、`hasCreateTime`、`hasUpdateTime`、`fields`、`createFields`、`updateFields`、`voFields`、`searchableFields`。
- **`FieldModel` 属性**：`columnName`、`fieldName`、`fieldNameCap`、`dataType`、`javaType`、`tsType`（`bigint` 已映射为 `string`）、`comment`、`primaryKey`、`autoIncrement`、`nullable`、`logicDelete`、`createTimeField`、`updateTimeField`、`sensitive`、`largeText`、`maxLength`。
- **转义避坑**：JS 模板字符串 `${...}` 需写成 `` `${r"${var}"}` `` 或 `<#noparse>...</#noparse>`；数字字面量（如 `maxLength`）加 `?c` 避免千分位逗号。
