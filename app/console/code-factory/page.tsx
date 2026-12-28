"use client";

import { useMemo, useState } from "react";
import {
  Download,
  PanelTopClose,
  PanelTopOpen,
  SquareTerminal,
} from "lucide-react";
import { toast } from "sonner";
import {
  ConsolePageHeader,
  CREST_OUTLINE_BTN_CLASS,
} from "@/components/console/ConsolePageHeader";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { useAccess } from "@/hooks/useAccess";
import { notifyApiError } from "@/lib/api";
import { downloadCodeZip, generateCode } from "@/lib/api/codeFactory";
import { PERM } from "@/lib/permission-codes";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE, type CodeGenPreview, type CodeGenRequest, type CodeGenSide } from "@/types";
import { CodePreview } from "./_components/CodePreview";
import { FileTree } from "./_components/FileTree";
import {
  GeneratePanel,
  type CodeGenFormState,
} from "./_components/GeneratePanel";
import {
  buildFileIndex,
  isMarkdownNode,
  normalizeBackendTree,
  type IndexedTreeFile,
} from "./_components/files";

// 代码工厂：
// 1) 顶栏可一键隐藏/展开生成器并下载 ZIP；
// 2) 下方为独立「左目录树（后端/前端切换）+ 右按需打开可关闭预览区」IDE 布局。
// 权限由 console layout 的 RequireAdmin 统一守（需在菜单管理注册 /console/code-factory）。
export default function CodeFactoryPage() {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canGenerate = hasPerm(PERM.rapiddev.code.save);
  const canDownload = hasPerm(PERM.rapiddev.code.download);

  const [form, setForm] = useState<CodeGenFormState>({
    tableName: "",
    serviceModule: "",
    basePackage: "",
    domainName: "",
    includeTests: true,
    includeFrontend: true,
  });
  const [generatorOpen, setGeneratorOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [result, setResult] = useState<CodeGenPreview | null>(null);
  const [activeSide, setActiveSide] = useState<CodeGenSide>("backend");
  const [openPaths, setOpenPaths] = useState<string[]>([]);
  const [activePath, setActivePath] = useState("");
  // 生成时锁定的完整请求配置——下载 ZIP 用它，避免生成后再改参数导致下载包与预览不一致。
  const [generatedRequest, setGeneratedRequest] =
    useState<CodeGenRequest | null>(null);

  const backendTree = useMemo(
    () => (result ? normalizeBackendTree(result) : []),
    [result],
  );
  const frontendTree = useMemo(
    () => result?.frontendTree ?? [],
    [result],
  );
  const fileIndex = useMemo(
    () => buildFileIndex(backendTree, frontendTree),
    [backendTree, frontendTree],
  );
  const openFiles = useMemo(
    () =>
      openPaths
        .map((p) => fileIndex.get(p))
        .filter((item): item is IndexedTreeFile => Boolean(item)),
    [openPaths, fileIndex],
  );
  const readmePath = useMemo(() => {
    for (const item of fileIndex.values()) {
      if (isMarkdownNode(item.node)) return item.key;
    }
    return null;
  }, [fileIndex]);

  const fileCount = result?.fileCount ?? fileIndex.size;

  function handleFormChange(patch: Partial<CodeGenFormState>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  async function handleGenerate() {
    if (!canGenerate) return;
    const tableName = form.tableName.trim();
    if (!tableName || loading) return;

    const req: CodeGenRequest = {
      tableName,
      includeTests: form.includeTests,
      includeFrontend: form.includeFrontend,
      ...(form.serviceModule.trim()
        ? { serviceModule: form.serviceModule.trim() }
        : {}),
      ...(form.basePackage.trim()
        ? { basePackage: form.basePackage.trim() }
        : {}),
      ...(form.domainName.trim()
        ? { domainName: form.domainName.trim() }
        : {}),
    };

    // 先清空上次结果与已打开标签。
    setResult(null);
    setGeneratedRequest(null);
    setOpenPaths([]);
    setActivePath("");
    setActiveSide("backend");
    setLoading(true);
    try {
      const data = await generateCode(req);
      setResult(data);
      setGeneratedRequest(req);
      toast.success("生成成功");
    } catch (err) {
      notifyApiError(err, "生成失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload() {
    if (!canDownload || !generatedRequest || downloading) return;
    setDownloading(true);
    try {
      await downloadCodeZip(generatedRequest);
      toast.success("压缩包已下载");
    } catch (err) {
      notifyApiError(err, "下载失败");
    } finally {
      setDownloading(false);
    }
  }

  function handleOpenFile(path: string) {
    setOpenPaths((prev) => (prev.includes(path) ? prev : [...prev, path]));
    setActivePath(path);
  }

  function handleClosePath(path: string) {
    const idx = openPaths.indexOf(path);
    if (idx === -1) return;
    const next = openPaths.filter((p) => p !== path);
    setOpenPaths(next);
    if (activePath === path) {
      setActivePath(next[Math.min(idx, next.length - 1)] ?? "");
    }
  }

  function handleCloseAll() {
    setOpenPaths([]);
    setActivePath("");
  }

  return (
    <div className="flex flex-col gap-4">
      {/* 曜石冠顶：标题 + 生成摘要 + 生成器显隐切换 + 下载 ZIP */}
      <ConsolePageHeader
        defaultTitle="代码工厂"
        icon={SquareTerminal}
        subtitle={
          result
            ? [
                result.entityName || result.tableName,
                result.domainPackage || null,
                `${fileCount} 个文件`,
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        defaultSubtitle="选择数据表一键生成前后端 CRUD 代码并预览下载"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn("h-8 gap-1.5", CREST_OUTLINE_BTN_CLASS)}
              onClick={() => setGeneratorOpen((v) => !v)}
            >
              {generatorOpen ? (
                <>
                  <PanelTopClose className="size-3.5" />
                  隐藏生成器
                </>
              ) : (
                <>
                  <PanelTopOpen className="size-3.5" />
                  显示生成器
                </>
              )}
            </Button>
            {canDownload && generatedRequest && (
              <Button
                type="button"
                size="sm"
                className="h-8 gap-1.5"
                onClick={handleDownload}
                disabled={downloading}
              >
                {downloading ? <Spinner /> : <Download className="size-3.5" />}
                下载 ZIP
              </Button>
            )}
          </>
        }
      />

      {/* 独立可隐藏生成器面板 */}
      {generatorOpen && (
        <GeneratePanel
          form={form}
          onFormChange={handleFormChange}
          onGenerate={handleGenerate}
          loading={loading}
          canGenerate={canGenerate}
        />
      )}

      {/* 下方工作区：加载态 / 空态 / IDE 双栏（左目录树 + 右按需打开预览区） */}
      {loading ? (
        <div className="flex h-[60vh] flex-col items-center justify-center gap-3 rounded-2xl border border-border/75 bg-surface text-sm text-muted-foreground shadow-xs">
          <Spinner className="size-6" />
          正在生成代码…
        </div>
      ) : !result ? (
        <div className="flex min-h-[45vh] flex-col">
          <Empty className="flex-1 rounded-2xl border border-border/75 bg-surface shadow-xs">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SquareTerminal />
              </EmptyMedia>
              <EmptyTitle>暂无生成结果</EmptyTitle>
              <EmptyDescription>
                在上方选择或输入数据库表名并点击「生成代码」，即可按目录树浏览并按需打开预览。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <div
          className={cn(
            "flex flex-col gap-3 lg:flex-row",
            generatorOpen
              ? "h-[68vh] lg:h-[calc(100svh-16.5rem)]"
              : "h-[76vh] lg:h-[calc(100svh-9.5rem)]",
          )}
        >
          <FileTree
            backendTree={backendTree}
            frontendTree={frontendTree}
            activeSide={activeSide}
            onSideChange={setActiveSide}
            openPaths={openPaths}
            activePath={activePath}
            onOpenFile={handleOpenFile}
          />
          <CodePreview
            openFiles={openFiles}
            activePath={activePath}
            onSelectPath={setActivePath}
            onClosePath={handleClosePath}
            onCloseAll={handleCloseAll}
            readmePath={readmePath}
            onOpenFile={handleOpenFile}
          />
        </div>
      )}
    </div>
  );
}
