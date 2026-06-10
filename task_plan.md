# 任务计划：管理员多文件上传与索引恢复

## 目标

根据已确认规格 `docs/superpowers/specs/2026-06-10-personal-knowledge-agent-upload-index-design.md` 实现：

1. 管理员上传文档支持页面待上传列表、多文件选择、勾选/取消勾选、逐文件上传状态。
2. 【索引变更】在浏览器到后端断开后记录待重试，并在网络恢复后自动重试；手动再次点击也能发起新请求。
3. 后端索引构建对 manifest 中已有 `error` 的文档不再因文件 hash 未变而跳过，允许 embedding 服务恢复后重新索引并清除错误。

## 阶段

| 阶段 | 状态 | 内容 |
| --- | --- | --- |
| 1 | complete | 补充读取相关 UI 文案、样式和当前 API/服务实现，确认修改点。 |
| 2 | complete | 实现后端 failed manifest entry 重试逻辑。 |
| 3 | complete | 实现前端上传队列、多文件选择、勾选和逐文件上传状态。 |
| 4 | complete | 实现索引构建失败后的待重试状态、online 自动重试和手动重试清错。 |
| 5 | complete | 更新中英文 UI 文案和样式。 |
| 6 | complete | 用户本地执行 `npm --prefix frontend run build` 和 `python -m compileall backend/app`，均通过。 |
| 7 | complete | 更新进度文件，总结变更和验证结果。 |

## 决策

- 不新增后端批量上传接口；前端逐个调用现有 `POST /api/documents/upload`。
- 上传默认顺序执行，降低后端压力并简化状态显示。
- 旧索引错误不作为跳过条件；有 `error` 的文档必须在下一次增量索引中重试。
- 前端索引构建失败先按可重试处理；401 仍由现有 API client 登出。

## 风险与约束

- 当前工作区已有多处用户/既有未提交改动；本任务只改必要文件，不提交 commit，避免混入无关变更。
- 规划文件用于本次实现过程，必须随进展更新。

## 遇到的错误

| 错误 | 尝试次数 | 解决方案 |
| --- | --- | --- |
| Bash 安全分类器临时不可用，曾阻止 `npm --prefix frontend run build` 和 `python -m compileall backend/app` 执行 | 多次 | 已完成静态代码检查；后续用户本地执行两条验证命令均通过。 |
