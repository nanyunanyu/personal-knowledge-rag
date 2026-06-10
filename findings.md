# 发现记录：管理员多文件上传与索引恢复

## 已确认需求

- 多文件上传采用页面待上传列表，而不是只依赖系统文件选择器。
- 索引网络恢复采用自动重试：浏览器网络恢复后自动重新触发【索引变更】。
- 同时处理浏览器到后端断开、后端到在线 embedding 服务断开两类问题。

## 已读关键文件

- `frontend/src/pages/AdminPage.tsx`：当前只保存单个 `selectedFile`，上传按钮调用 `uploadMutation.mutate(selectedFile)`；索引构建使用 `buildMutation`。
- `frontend/src/api/client.ts`：`uploadDocument(file)` 使用 FormData 单文件上传；`buildIndex()` 调用 `POST /api/index/build`。
- `backend/app/indexing/service.py`：`build_index()` 的 skip 条件只看 file hash 和 embedding config，未排除已有 `error` 的 manifest entry。
- `backend/app/api/routes/documents.py`：上传 endpoint 是单文件 `UploadFile`。
- `backend/app/api/routes/index.py`：索引构建 endpoint 是同步 `build_index(force_rebuild=False)`。

## 实现提示

- 后端核心修复是将 skip 条件改为 `previous and not previous.get("error") and ...`。
- 前端可用本地 `PendingUpload` 类型保存 `id/file/checked/status/error`。
- 网络恢复自动重试可通过 `window.addEventListener("online", ...)` 与 `pendingIndexRetry` state 实现。
