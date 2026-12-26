import { Container } from "@/components/Container";
import { LogoMark } from "@/components/LogoMark";

// 前台底部（方案 B 无界画布）：杂志风安静双栏收尾（左品牌与简介 / 右版权）。
export function Footer() {
  return (
    <footer className="border-t border-border/50">
      <Container className="flex flex-wrap items-end justify-between gap-4 py-6 text-xs text-muted-foreground">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark bare className="size-5" />
            <span className="font-brand text-sm font-semibold text-foreground">Joker Box</span>
          </div>
          <p className="mt-1">ALL IN 是种智慧</p>
        </div>
        <span>© {new Date().getFullYear()} Joker Box</span>
      </Container>
    </footer>
  );
}
