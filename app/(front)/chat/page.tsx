import { RequirePermission } from "@/components/RequirePermission";
import { ChatFullPage } from "./_components/ChatFullPage";

// 独立全屏 AI 对话页（前台导航页，由后台菜单管理配置 /chat 路径与角色权限）。
export default function ChatPage() {
  return (
    <RequirePermission>
      <ChatFullPage />
    </RequirePermission>
  );
}
