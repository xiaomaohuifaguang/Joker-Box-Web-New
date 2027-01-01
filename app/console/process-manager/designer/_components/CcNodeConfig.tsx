"use client";

import { cn } from "@/lib/utils";
import type { ProcessFlowNode, ProcessNodeData } from "@/components/process-flow/nodes";
import { CandidatePoolFields, useCandidateUserNames } from "./CandidateSelects";
import { validationFieldHighlight } from "./ProcessValidationPanel";

// 自动抄送节点（ccNode）属性配置：仅配置用户 / 角色 / 部门抄送池，运行时并集去重且不阻塞流转。
export function CcNodeConfig({
  node,
  readOnly,
  highlightField,
  onChange,
}: {
  node: ProcessFlowNode;
  readOnly: boolean;
  highlightField?: string | null;
  onChange: (patch: Partial<ProcessNodeData>) => void;
}) {
  const d = node.data;
  const names = d.__names ?? {};

  function mergeNames(added: Record<string, string>) {
    if (Object.keys(added).length === 0) return;
    onChange({ __names: { ...names, ...added } });
  }

  useCandidateUserNames(node.id, [d.ccUsers], names, mergeNames);

  return (
    <div className="space-y-3 pb-6">
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        流程流经该节点时自动向以下对象发送抄送（取并集去重），不阻塞后续节点流转。
      </p>
      <div
        data-validation-field="ccUsers"
        className={cn(
          "space-y-2.5",
          validationFieldHighlight(highlightField, "ccUsers"),
        )}
      >
        <CandidatePoolFields
          users={d.ccUsers ?? ""}
          roles={d.ccRoles ?? ""}
          depts={d.ccDepts ?? ""}
          names={names}
          disabled={readOnly}
          userLabel="抄送用户"
          roleLabel="抄送角色"
          deptLabel="抄送部门"
          onChangeUsers={(ids) => onChange({ ccUsers: ids || undefined })}
          onChangeRoles={(ids) => onChange({ ccRoles: ids || undefined })}
          onChangeDepts={(ids) => onChange({ ccDepts: ids || undefined })}
          onMergeNames={mergeNames}
        />
      </div>
    </div>
  );
}
