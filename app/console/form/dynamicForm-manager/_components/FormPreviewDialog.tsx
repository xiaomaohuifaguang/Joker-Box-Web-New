"use client";

import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Braces } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/useUser";
import { filterUserOrgIdsForDefault, useOrgTreeIndex, type OrgTreeIndex } from "@/lib/org-tree";
import type {
  DynamicFormField,
  OrgSelectorProps,
  OrgUserSelectorProps,
  User,
  UserSelectorProps,
} from "@/types";
import type { DesignerState } from "./designer-state";
import {
  DynamicFormRenderer,
  type DynamicFormRendererHandle,
} from "./DynamicFormRenderer";

// 设计器本地预览：按定稿 4.2~4.4 规则基于当前登录用户模拟动态默认值。
function simulateDynamicDefault(
  field: DynamicFormField,
  user: User | null,
  orgIndex: OrgTreeIndex,
): DynamicFormField {
  if (field.type !== "CUSTOM" || !user) return field;
  const userOrgIds = (user.orgs ?? [])
    .map((o) => o.id)
    .filter((id): id is number => typeof id === "number");

  if (field.customType === "ORG_SELECTOR") {
    const p = (field.props ?? {}) as OrgSelectorProps;
    if (p.defaultValueMode !== "CURRENT_USER_ORG") return field;
    const filtered = filterUserOrgIdsForDefault(userOrgIds, orgIndex, {
      rootOrgId: p.rootOrgId,
      excludeVirtualRoot: p.excludeVirtualRoot,
    });
    const resolved =
      p.multiple === true
        ? p.maxCount != null && p.maxCount > 0
          ? filtered.slice(0, p.maxCount)
          : filtered
        : filtered.length > 0
          ? [filtered[0]]
          : [];
    return { ...field, defaultValue: resolved };
  }

  if (field.customType === "USER_SELECTOR") {
    const p = (field.props ?? {}) as UserSelectorProps;
    if (p.defaultValueMode !== "CURRENT_USER") return field;
    return { ...field, defaultValue: user.userId != null ? [user.userId] : [] };
  }

  if (field.customType === "ORG_USER_SELECTOR") {
    const p = (field.props ?? {}) as OrgUserSelectorProps;
    if (p.defaultValueMode !== "CURRENT_USER_AND_ORG") return field;
    const filtered = filterUserOrgIdsForDefault(userOrgIds, orgIndex, {
      rootOrgId: p.rootOrgId,
      excludeVirtualRoot: p.excludeVirtualRoot,
    });
    const orgIds =
      p.orgMultiple === true
        ? p.orgMaxCount != null && p.orgMaxCount > 0
          ? filtered.slice(0, p.orgMaxCount)
          : filtered
        : filtered.length > 0
          ? [filtered[0]]
          : [];
    const userIds =
      orgIds.length === 0 && p.validateRelation !== false
        ? []
        : user.userId != null
          ? [user.userId]
          : [];
    return { ...field, defaultValue: { orgIds, userIds } };
  }

  return field;
}

// 预览：真实控件按 24 栅格渲染（可交互 + 提交校验 + 分组可折叠）。渲染引擎见 DynamicFormRenderer。
export function FormPreviewDialog({
  open,
  onClose,
  state,
}: {
  open: boolean;
  onClose: () => void;
  state: DesignerState;
}) {
  const { user } = useUser();
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dataOpen, setDataOpen] = useState(false);
  const [dataJson, setDataJson] = useState("");
  const [prevOpen, setPrevOpen] = useState(open);
  const rendererRef = useRef<DynamicFormRendererHandle>(null);

  // 每次重新打开预览时重置临时填报态，避免残留上次的填写值与错误红字。
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) {
      setValues({});
      setErrors({});
      setDataOpen(false);
    }
  }

  const allFields = useMemo(
    () => [...state.fields, ...state.groups.flatMap((g) => g.fields)],
    [state.fields, state.groups],
  );

  const hasDynamicOrgDefault = useMemo(
    () =>
      allFields.some(
        (f) =>
          f.type === "CUSTOM" &&
          (f.props?.defaultValueMode === "CURRENT_USER_ORG" ||
            f.props?.defaultValueMode === "CURRENT_USER_AND_ORG"),
      ),
    [allFields],
  );

  const { index: orgIndex } = useOrgTreeIndex(open && hasDynamicOrgDefault);

  const previewFields = useMemo(
    () => state.fields.map((f) => simulateDynamicDefault(f, user, orgIndex)),
    [state.fields, user, orgIndex],
  );
  const previewGroups = useMemo(
    () =>
      state.groups.map((g) => ({
        ...g,
        fields: g.fields.map((f) => simulateDynamicDefault(f, user, orgIndex)),
      })),
    [state.groups, user, orgIndex],
  );

  function setValue(fieldId: string, v: unknown) {
    setValues((prev) => ({ ...prev, [fieldId]: v }));
    setErrors((prev) => {
      if (!(fieldId in prev)) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  }

  function submit() {
    const nextErrors = rendererRef.current?.validate() ?? {};
    setErrors(nextErrors);
    const count = Object.keys(nextErrors).length;
    if (count === 0) {
      toast.success("校验通过");
    } else {
      rendererRef.current?.scrollToFirstError(nextErrors);
      toast.error(`${count} 个字段校验未通过`);
    }
  }

  function reset() {
    setValues({});
    setErrors({});
    rendererRef.current?.clearEdgeTriggers();
  }

  function collectData() {
    return rendererRef.current?.collectData() ?? {};
  }

  function openDataDialog() {
    setDataJson(JSON.stringify(collectData(), null, 2));
    setDataOpen(true);
  }

  function copyData() {
    navigator.clipboard
      .writeText(dataJson)
      .then(() => toast.success("已复制"))
      .catch(() => toast.error("复制失败"));
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent
          className="flex min-h-[min(560px,75vh)] max-h-[85vh] flex-col bg-surface sm:max-w-6xl"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{state.name || "未命名表单"}</DialogTitle>
          </DialogHeader>
          {state.description && (
            <p className="text-sm text-muted-foreground">{state.description}</p>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
            {open && (
              <DynamicFormRenderer
                ref={rendererRef}
                fields={previewFields}
                groups={previewGroups}
                linkageRules={state.linkageRules ?? []}
                values={values}
                errors={errors}
                onChange={setValue}
                scene="preview"
              />
            )}
          </div>
          {allFields.length > 0 && (
            <DialogFooter>
              <Button variant="outline" onClick={reset}>
                重置
              </Button>
              <Button variant="outline" onClick={openDataDialog}>
                <Braces className="h-4 w-4" />
                查看数据
              </Button>
              <Button onClick={submit}>提交</Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={dataOpen} onOpenChange={setDataOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>表单数据</DialogTitle>
          </DialogHeader>
          <pre className="max-h-[60vh] overflow-auto rounded-md border bg-muted/50 p-3 text-xs leading-relaxed">
            {dataJson}
          </pre>
          <DialogFooter>
            <Button variant="outline" onClick={copyData}>
              复制
            </Button>
            <Button onClick={() => setDataOpen(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
