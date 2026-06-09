export type Language = "zh" | "en";
export type ThemeMode = "light" | "dark";
export type PageKey = "chat" | "documents" | "retrieval" | "evaluation" | "settings";

export const LANGUAGE_STORAGE_KEY = "knowledge-rag-language";
export const THEME_STORAGE_KEY = "knowledge-rag-theme";

export const pageOrder: PageKey[] = ["chat", "documents", "retrieval", "evaluation", "settings"];

export const retrievalDefaultQueries: Record<Language, string> = {
  zh: "MySQL 索引什么时候会失效？",
  en: "When does a MySQL index stop being used?"
};

export const appCopy = {
  zh: {
    metaTitle: "个人知识库 RAG",
    brand: {
      mark: "知识",
      title: "个人知识库",
      subtitle: "证据工作台"
    },
    shell: {
      navigationLabel: "主导航",
      kicker: "知识工作台"
    },
    controls: {
      languageLabel: "界面语言",
      themeLabel: "主题色",
      chinese: "中文",
      english: "EN",
      light: "浅色",
      dark: "深色"
    },
    pages: {
      chat: {
        navLabel: "问答",
        navDescription: "基于证据的知识问答",
        title: "问答",
        subtitle: "围绕已索引知识库提问，并保留引用来源。"
      },
      documents: {
        navLabel: "文档",
        navDescription: "语料与索引管理",
        title: "文档",
        subtitle: "上传、扫描、索引并检查本地知识语料。"
      },
      retrieval: {
        navLabel: "检索",
        navDescription: "向量证据调试",
        title: "检索调试",
        subtitle: "在调提示词和答案生成前，先检查向量索引返回的证据。"
      },
      evaluation: {
        navLabel: "评估",
        navDescription: "质量与回归检查",
        title: "评估",
        subtitle: "追踪检索质量与基于证据回答的回归变化。"
      },
      settings: {
        navLabel: "设置",
        navDescription: "运行配置概览",
        title: "设置",
        subtitle: "MVP 阶段只读展示当前运行配置。"
      }
    },
    topbar: {
      index: "索引",
      docs: "文档",
      chunks: "分块",
      ready: "就绪",
      empty: "空"
    },
    health: {
      checking: "检查 API",
      offline: "API 离线",
      online: "API 在线"
    },
    chat: {
      eyebrow: "问答 / 证据回答",
      title: "问答链路将在检索调试稳定后接入",
      description: "当前实现优先完成文档入库和检索调试。问答页面会使用同一套引用数据结构，因此回答不会脱离来源证据。",
      composerInputLabel: "问答消息输入框",
      composerPlaceholder: "从知识库中提问...",
      send: "发送",
      sourcesEyebrow: "来源",
      sourcesTitle: "引用来源",
      sourcesDescription: "问答接入后，这里会展示 PDF 页码、Markdown 标题和 chunk 片段。"
    },
    documents: {
      metrics: {
        documents: "文档",
        indexed: "已索引",
        chunks: "分块",
        ready: "向量库就绪",
        empty: "空索引",
        storage: "存储"
      },
      command: {
        eyebrow: "语料入口",
        title: "文档上传与索引",
        description: "支持 assets/ 中的种子文件和上传到 data/uploads/ 的 PDF、Markdown、TXT。",
        chooseFile: "选择文件",
        upload: "上传",
        indexChanged: "索引变更",
        rebuild: "重建"
      },
      alerts: {
        operationFailed: "操作失败。请确认后端已启动，并检查终端日志。"
      },
      inventory: {
        eyebrow: "清单",
        title: "文档清单",
        empty: "还没有发现文档。请把文件放入 assets/ 或上传文件。"
      },
      table: {
        name: "名称",
        type: "类型",
        size: "大小",
        status: "状态",
        chunks: "分块",
        updated: "更新",
        action: "操作"
      },
      status: {
        indexed: "已索引",
        pending: "待处理"
      },
      actions: {
        deleteTitle: "删除上传文件或移除索引分块"
      },
      confirmations: {
        reset: "重建会重新生成向量索引。是否继续？",
        deletePrefix: "删除",
        deleteSuffix: "？assets 文件只会从索引中移除。"
      }
    },
    retrieval: {
      eyebrow: "检索调试",
      title: "检索调试台",
      description: "直接查看 Chroma 返回的 chunks、分数和来源，先调检索，再调回答。",
      defaultQuery: retrievalDefaultQueries.zh,
      queryPlaceholder: "输入检索问题",
      search: "搜索",
      topK: "Top K",
      sourceType: "来源类型",
      allSources: "全部",
      sourceOptions: {
        pdf: "PDF",
        markdown: "Markdown",
        text: "Text"
      },
      states: {
        error: "检索失败。请先构建索引，并确认 embedding 模型可用。",
        loading: "正在检索向量库...",
        empty: "没有返回结果。"
      },
      score: "分数",
      metadata: "元数据",
      pagePrefix: "第 ",
      pageSuffix: " 页"
    },
    evaluation: {
      eyebrow: "评估",
      title: "评估报告将在问答链路完成后接入",
      description: "计划使用 15 条中文 Golden QA，优先自动统计 Recall@3/5、MRR、引用来源准确率和无结果率。"
    },
    settings: {
      eyebrow: "设置",
      title: "配置由 .env 管理",
      description: "MVP 阶段此页面只展示运行态信息。LLM、Embedding、Chunk、Retriever 和 Rerank 配置会从后端 .env 读取，避免在浏览器中暴露密钥。",
      embedding: "向量模型",
      retrieverK: "检索 K",
      chunk: "切块",
      vectorStore: "向量库"
    }
  },
  en: {
    metaTitle: "Personal Knowledge RAG",
    brand: {
      mark: "知识",
      title: "Knowledge RAG",
      subtitle: "Evidence workbench"
    },
    shell: {
      navigationLabel: "Primary navigation",
      kicker: "Knowledge Desk"
    },
    controls: {
      languageLabel: "Interface language",
      themeLabel: "Color theme",
      chinese: "中文",
      english: "EN",
      light: "Light",
      dark: "Dark"
    },
    pages: {
      chat: {
        navLabel: "Chat",
        navDescription: "Grounded Q&A",
        title: "Chat",
        subtitle: "Ask questions against your indexed knowledge base with citations."
      },
      documents: {
        navLabel: "Documents",
        navDescription: "Corpus and index",
        title: "Documents",
        subtitle: "Upload, scan, index, and inspect the local corpus."
      },
      retrieval: {
        navLabel: "Retrieval",
        navDescription: "Evidence debug",
        title: "Retrieval Debug",
        subtitle: "Probe the vector index before tuning prompts or answer generation."
      },
      evaluation: {
        navLabel: "Evaluation",
        navDescription: "Quality checks",
        title: "Evaluation",
        subtitle: "Track retrieval quality and grounded-answer regressions."
      },
      settings: {
        navLabel: "Settings",
        navDescription: "Runtime config",
        title: "Settings",
        subtitle: "Read-only runtime configuration summary for the MVP."
      }
    },
    topbar: {
      index: "Index",
      docs: "Docs",
      chunks: "Chunks",
      ready: "Ready",
      empty: "Empty"
    },
    health: {
      checking: "Checking API",
      offline: "API offline",
      online: "API online"
    },
    chat: {
      eyebrow: "Chat / Grounded answer",
      title: "The chat pipeline will connect after retrieval debug stabilizes",
      description: "The current implementation prioritizes document intake and retrieval debugging. Chat will reuse the same citation data shape so answers stay anchored to source evidence.",
      composerInputLabel: "Chat message input",
      composerPlaceholder: "Ask from the knowledge base...",
      send: "Send",
      sourcesEyebrow: "Sources",
      sourcesTitle: "Citation sources",
      sourcesDescription: "After chat is connected, this rail will show PDF pages, Markdown headings, and chunk snippets."
    },
    documents: {
      metrics: {
        documents: "Documents",
        indexed: "indexed",
        chunks: "Chunks",
        ready: "vector store ready",
        empty: "empty index",
        storage: "Storage"
      },
      command: {
        eyebrow: "Corpus intake",
        title: "Document upload and indexing",
        description: "Supports seed files in assets/ and uploaded PDF, Markdown, and TXT files in data/uploads/.",
        chooseFile: "Choose file",
        upload: "Upload",
        indexChanged: "Index changed",
        rebuild: "Rebuild"
      },
      alerts: {
        operationFailed: "Operation failed. Confirm the backend is running and check the terminal logs."
      },
      inventory: {
        eyebrow: "Inventory",
        title: "Document inventory",
        empty: "No documents found yet. Place files in assets/ or upload a file."
      },
      table: {
        name: "Name",
        type: "Type",
        size: "Size",
        status: "Status",
        chunks: "Chunks",
        updated: "Updated",
        action: "Action"
      },
      status: {
        indexed: "Indexed",
        pending: "Pending"
      },
      actions: {
        deleteTitle: "Delete uploaded file or remove indexed chunks"
      },
      confirmations: {
        reset: "Rebuild will regenerate the vector index. Continue?",
        deletePrefix: "Delete ",
        deleteSuffix: "? assets files are only removed from the index."
      }
    },
    retrieval: {
      eyebrow: "Retrieval Debug",
      title: "Retrieval console",
      description: "Inspect chunks, scores, and sources returned by Chroma before tuning retrieval or answer generation.",
      defaultQuery: retrievalDefaultQueries.en,
      queryPlaceholder: "Enter a retrieval question",
      search: "Search",
      topK: "Top K",
      sourceType: "Source type",
      allSources: "All",
      sourceOptions: {
        pdf: "PDF",
        markdown: "Markdown",
        text: "Text"
      },
      states: {
        error: "Retrieval failed. Build the index first and confirm the embedding model is available.",
        loading: "Searching the vector store...",
        empty: "No results returned."
      },
      score: "score",
      metadata: "metadata",
      pagePrefix: "p.",
      pageSuffix: ""
    },
    evaluation: {
      eyebrow: "Evaluation",
      title: "Evaluation reports will connect after the chat pipeline is ready",
      description: "The plan is to use 15 Chinese Golden QA items and automatically track Recall@3/5, MRR, citation accuracy, and no-result rate first."
    },
    settings: {
      eyebrow: "Settings",
      title: "Configuration is managed by .env",
      description: "For the MVP, this page only summarizes runtime information. LLM, Embedding, Chunk, Retriever, and Rerank settings are read from the backend .env to avoid exposing secrets in the browser.",
      embedding: "Embedding",
      retrieverK: "Retriever K",
      chunk: "Chunk",
      vectorStore: "Vector store"
    }
  }
} as const;

export type AppCopy = (typeof appCopy)[Language];
export type ChatCopy = AppCopy["chat"];
export type DocumentsCopy = AppCopy["documents"];
export type RetrievalCopy = AppCopy["retrieval"];
export type EvaluationCopy = AppCopy["evaluation"];
export type HealthCopy = AppCopy["health"];
export type SettingsCopy = AppCopy["settings"];
