import type { ReactNode } from "react";
import type { DynamicFormField } from "@/types";

// 自定义组件渲染场景：
// - design-default: 设计器静态默认值编辑（放宽 CURRENT_USER_ORG 运行时范围限制）
// - preview: 设计器本地预览（基于当前登录人本地模拟动态默认值）
// - fill: 独立填报 / 流程发起与编辑（真实运行时）
// - detail: 实例详情 / 流程只读查看
// - condition: 联动规则 / 流程网关条件目标值选择（放宽运行时范围限制）
export type CustomFieldScene =
  | "design-default"
  | "preview"
  | "fill"
  | "detail"
  | "condition";

// 自定义组件标准 React Props 契约（对接定稿方案 7.2）。
export interface CustomFieldControlProps {
  field: DynamicFormField;
  value: unknown;
  onChange: (v: unknown) => void;
  displayValue?: unknown;
  disabled?: boolean;
  formData?: Record<string, unknown>;
  scene?: CustomFieldScene;
}

// 自定义组件专用属性配置面板 Props。
export interface CustomFieldConfigProps {
  field: DynamicFormField;
  onChange: (patch: Partial<DynamicFormField>) => void;
}

// 自定义组件注册表条目。
export interface CustomFieldMeta {
  customType: string;
  label: string;
  defaultProps: () => Record<string, unknown>;
  defaultValue: () => unknown;
  /** 清空提交（如流程 collectAllData）时发给后端的规范空值结构 */
  emptyValue: (field: DynamicFormField) => unknown;
  Control: (props: CustomFieldControlProps) => ReactNode;
  ConfigPanel: (props: CustomFieldConfigProps) => ReactNode;
}
