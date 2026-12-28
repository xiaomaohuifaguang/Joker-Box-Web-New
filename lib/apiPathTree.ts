import { apiPathKey } from "@/types";
import type { ApiPathBindServer, ApiPathSaveServer } from "@/types";

// 由选中集合 + api 关系树构建保存回传的 apiPathTree：
// 仅含选中项，按 server -> 分组 嵌套，apiPath 保留 path + server + roleBind: true。
// 共用于 permission-manager（权限节点绑 api）与 role-manager（角色绑 api）的保存。
export function buildApiPathSaveTree(
  tree: ApiPathBindServer[],
  selected: Set<string>,
): ApiPathSaveServer[] {
  const result: ApiPathSaveServer[] = [];
  for (const svc of tree) {
    const groups: ApiPathSaveServer["groups"] = [];
    for (const grp of svc.groups) {
      const apiPaths = grp.apiPaths
        .filter((ap) => selected.has(apiPathKey(ap.server, ap.path)))
        .map((ap) => ({ path: ap.path, server: ap.server, roleBind: true }));
      if (apiPaths.length)
        groups.push({ groupName: grp.groupName, apiPaths });
    }
    if (groups.length) result.push({ server: svc.server, groups });
  }
  return result;
}
