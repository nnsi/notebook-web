# CLAUDE.md

このファイルは、このリポジトリでコードを扱う際のClaude Code (claude.ai/code) へのガイダンスを提供します。

## プロジェクト概要

IndexedDBを使用したローカルドキュメントストレージを備えたReactベースのノートブックWebアプリケーションです。TypeScriptで記述され、ViteをビルドツールとしてTailwind CSSでスタイリングしています。

## 開発コマンド

```bash
# 開発サーバーの起動
npm run dev

# プロダクションビルド
npm run build

# プロダクションビルドのプレビュー
npm run preview

# 依存関係のインストール
npm install
```

## アーキテクチャ

### コア技術
- **React 18** + TypeScript（UIレイヤー）
- **Vite**（ビルドツール・開発サーバー）
- **Tailwind CSS v4**（@tailwindcss/viteプラグイン経由でのスタイリング）
- **IndexedDB**（`idb`ライブラリ経由でのローカルドキュメント永続化）

### 主要コンポーネント構成

- **App.tsx**: メインアプリケーションコンポーネント、以下を管理:
  - ドキュメントの状態（コンテンツ、タイトル、見出し）
  - ドキュメントの永続化操作
  - UIの状態（サイドバー、ドキュメントリストの表示）
  - マークダウンコンテンツからの見出し抽出

- **components/Editor.tsx**: EditorRef経由での行スクロール機能を持つマークダウン対応テキストエディタ

- **components/Sidebar.tsx**: クリックでスクロール可能なドキュメント見出しを表示するナビゲーションサイドバー

- **components/DocumentList.tsx**: ドキュメントの読み込み、削除、新規作成のための管理インターフェース

- **utils/db.ts**: IndexedDBラッパー、以下を提供:
  - ドキュメントのCRUD操作（save、load、delete、getAllDocuments）
  - 'documents'ストアでの自動データベース初期化
  - updatedAtタイムスタンプでソートされたドキュメント

### データフロー

1. ドキュメントは自動インクリメントIDでIndexedDBに保存
2. Appコンポーネントが現在のドキュメント状態を保持し、コンポーネント間を調整
3. コンテンツ変更時にリアルタイムでマークダウン見出しを抽出
4. 日本語ユーザー向けのアプリケーション

### TypeScript設定

- 追加チェック付きのStrictモード有効（noUnusedLocals、noUnusedParameters）
- ES2020をターゲット、モジュール解決はbundlerに設定
- react-jsxトランスフォームでReact用にJSXを設定