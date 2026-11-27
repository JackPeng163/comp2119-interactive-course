# COMP2119 交互课堂

Intro to Algorithms and Data Structures · 中文交互式学习网站

把 COMP2119 的 12 份课程讲义和 5 份补充笔记做成了可操作的网页：可调输入的动画、分步伪代码、KaTeX 公式、SVG 图示和小测验。

## 技术栈

- React 19 + TypeScript + Vite
- Ant Design 5（UI 组件）
- Motion（动画）
- KaTeX（数学公式）
- React Router（页面导航）

## 本地运行

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
```

## 部署

Vercel 导入该仓库即可，框架预设选择 Vite，构建命令 `npm run build`，输出目录 `dist`。

## 目录结构

- `src/catalog.ts`：17 个课件页面与导航元数据
- `src/components/`：统一的布局、公式、伪代码、步骤控制、测验等共享组件
- `src/pages/lectures/`：12 份课程讲义页面（Lecture 00–11）
- `src/pages/notes/`：5 份补充笔记页面
