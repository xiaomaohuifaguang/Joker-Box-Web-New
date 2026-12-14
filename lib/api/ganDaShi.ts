import { api } from "@/lib/api";
import type {
  GanDaShiComment,
  GanDaShiCommentPageParam,
  GanDaShiPost,
  GanDaShiPostPageParam,
  Page,
} from "@/types";

// 干大事论坛接口：帖子（/ganDaShiPost/*）+ 评论（/ganDaShiComment/*）。
// 详情走 GET query(?id=)，删除走 POST query(?id=)；评论 postId/parentId/replayId 是 string。

// ---- 帖子 ----

// 帖子分页：POST /ganDaShiPost/queryPage，body 传参。
export async function queryPostPage(
  params: GanDaShiPostPageParam,
): Promise<Page<GanDaShiPost>> {
  const { data } = await api.post<Page<GanDaShiPost>>(
    "/ganDaShiPost/queryPage",
    { body: params },
  );
  return data;
}

// 帖子详情：GET /ganDaShiPost/info?id=。返回含 content(HTML) + text。
export async function getPostInfo(id: number): Promise<GanDaShiPost> {
  const { data } = await api.get<GanDaShiPost>("/ganDaShiPost/info", { id });
  return data;
}

// 发帖：POST /ganDaShiPost/add，body { title?, content(HTML), text?(纯文字) }，返回新帖 ID。
export async function addPost(post: {
  title?: string;
  content: string;
  text?: string;
}): Promise<number> {
  const { data } = await api.post<number>("/ganDaShiPost/add", { body: post });
  return data;
}

// 删帖：POST /ganDaShiPost/remove?id=。
export async function removePost(id: number): Promise<void> {
  await api.post<unknown>("/ganDaShiPost/remove", { params: { id } });
}

// ---- 评论 ----

// 评论分页：POST /ganDaShiComment/queryPage，body 传参。
// parentId 为空查帖子根评论；非空查该评论的子评论。
export async function queryCommentPage(
  params: GanDaShiCommentPageParam,
): Promise<Page<GanDaShiComment>> {
  const { data } = await api.post<Page<GanDaShiComment>>(
    "/ganDaShiComment/queryPage",
    { body: params },
  );
  return data;
}

// 评论详情：GET /ganDaShiComment/info?id=。
export async function getCommentInfo(id: number): Promise<GanDaShiComment> {
  const { data } = await api.get<GanDaShiComment>("/ganDaShiComment/info", {
    id,
  });
  return data;
}

// 发评论：POST /ganDaShiComment/add，body { postId, parentId?, replayId?, comment(HTML) }。
export async function addComment(comment: {
  postId: string;
  parentId?: string;
  replayId?: string;
  comment: string;
}): Promise<GanDaShiComment> {
  const { data } = await api.post<GanDaShiComment>("/ganDaShiComment/add", {
    body: comment,
  });
  return data;
}

// 删评论：POST /ganDaShiComment/remove?id=。
export async function removeComment(id: number): Promise<void> {
  await api.post<unknown>("/ganDaShiComment/remove", { params: { id } });
}
