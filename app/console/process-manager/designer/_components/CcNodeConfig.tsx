"use client";

import type { ProcessFlowNode, ProcessNodeData } from "@/components/process-flow/nodes";
import { useCandidateUserNames } from "./CandidateSelects";
import { CandidatePoolFieldCard } from "./CandidatePoolEditor";

// 自动抄送节点（ccNode）属性配置：统一选人策略组，运行时求值并去重抄送，不阻塞流转。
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

  useCandidateUserNames(node.id, [d.ccPool], names, mergeNames);

  return (
    <div className="space-y-3 pb-6">
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        流程流经该节点时自动向策略组命中人员发送抄送（去重），不阻塞后续节点流转。
      </p>
      <CandidatePoolFieldCard
        fieldName="ccPool"
        title={`自动抄送策略组${d.label ? ` · ${d.label}` : ""}`}
        value={d.ccPool}
        names={names}
        readOnly={readOnly}
        highlightField={highlightField}
        onChange={(ccPool) => onChange({ ccPool })}
        onMergeNames={mergeNames}
      />
    </div>
  );
}
