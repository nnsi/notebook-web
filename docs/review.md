# フロントエンドコンポーネントの粒度レビュー

本プロジェクト（React + TypeScript + Tailwind）の主な UI は以下の構成です。

- `src/App.tsx`: 画面全体の状態管理とレイアウト
- `src/components/Editor.tsx`: テキスト編集（Markdown 前提）の入力域
- `src/components/Sidebar.tsx`: 見出し（TOC）のサイドバー + オーバーレイ
- `src/components/DocumentList.tsx`: ドキュメント一覧モーダル
- `src/components/SnapshotList.tsx`: スナップショット一覧のサイドパネル
- `src/hooks/useDebounce.ts`: デバウンスフック
- `src/utils/db.ts`: IndexedDB（idb）を用いた永続化
- `src/utils/undoRedo.ts`: Undo/Redo 管理

## 結論（サマリ）

- 大枠の分離は概ね良好。Editor/Sidebar/各リストは「役割が明確」で、親（App）からの一方向データフローも素直。
- ただし「UI コンテナ（モーダル・パネル）とリストアイテム表示」「共通ボタン/ヘッダー」「抽象的なオーバーレイ」などの再利用単位が混在しており、粒度を一段細かく・横断で再利用できる単位に分解すると保守性が上がる。
- `App.tsx` に状態・副作用・イベント束ねが集約されており、責務がやや過多。カスタムフックとヘッダー UI の切り出しで見通しとテスト容易性が向上する。

## 現状の粒度評価と改善提案

### Editor.tsx（良好）

- 役割: テキスト編集とカーソル位置/スクロールのインペラティブ API を提供。
- 良い点: 親から `content` と `onChange` を受ける純粋コンポーネント。副作用がローカルに閉じており、再利用性が高い。
- 追加提案:
  - キーダウン（Tab 処理）やスクロールロジックは妥当。将来的にショートカットを拡充する場合は、キー操作をフックに抽出（例: `useEditorKeybinds`）。
  - アクセシビリティ: `aria-label` の付与や `placeholder` の文字化け修正は別途検討。

### Sidebar.tsx（分離を一段進めたい）

- 現状: オーバーレイとサイドバー本体、見出し行の表示/クリックまでを一つに内包。
- 課題: 「オーバーレイ表示」と「サイドバー UI」が密結合で、他モーダル/パネルでも同等のオーバーレイが必要になっている。
- 改善案:
  - `components/common/Overlay.tsx` を導入（`isOpen`, `onClick`）。
  - 見出し行を `HeadingItem` として分離（`level`, `text`, `onClick`）。
  - これにより DocumentList などのモーダルでもオーバーレイを共通利用可能。

### DocumentList.tsx（アイテム/モーダルの分割）

- 現状: モーダルレイアウト、ヘッダー（タイトル・閉じる）、新規作成ボタン、リストアイテム描画/削除を単一コンポーネントに包含。
- 課題: 表示コンテナとデータアイテムの関心が混在。ヘッダーやボタンも他所で再利用しづらい。
- 改善案:
  - `DocumentListModal`（モーダルコンテナ + ヘッダー + フッター）
  - `DocumentList`（スクロール領域・ul）
  - `DocumentListItem`（タイトル・更新日時・クリック/削除）
  - `ModalHeader`（タイトル + × ボタン）を共通化。
  - 日付表示はユーティリティに抽出（`formatDateTimeJP`）。

### SnapshotList.tsx（アイテム分割と共通ヘッダー）

- 現状: サイドパネル上でスナップショットのリスト/削除/復元ボタンを内包。
- 課題: DocumentList と同様、アイテム表示やヘッダーが直書きで再利用が難しい。
- 改善案:
  - `SnapshotListPanel`（パネルコンテナ）と `SnapshotListItem`（タイトル・日時・説明・操作）に分割。
  - `PanelHeader` を共通化し、閉じるボタン UI とラベルを一元管理。

### App.tsx（責務過多の解消）

- 現状の責務: ドキュメント CRUD, スナップショット CRUD, オートセーブ, Undo/Redo, キーボードショートカット, 見出し抽出, 各 UI のトグル管理。
- 課題: 状態と副作用が集中し見通し低下。単体テストもしづらい。
- 改善案（段階導入できる分割方針）:
  - ヘッダー UI の分離: `HeaderBar`（メニュー/UndoRedo/タイトル入力/保存状態/アクション群）。
  - カスタムフック化:
    - `useUndoRedo(initialContent, initialTitle)` で `canUndo/canRedo/undo/redo/pushContent/pushTitle` を提供。
    - `useDocuments()` で `documents/load/save/delete/currentDoc` と `loadDocuments/handleLoadDocument/handleDeleteDocument/handleNewDocument` を集約。
    - `useSnapshots(currentDocId)` で `snapshots/load/save/delete/restore` を集約。
    - `useAutoSave(content, title, deps...)` で保存タイミングと `isSaving/lastSaved` を管理。
    - `useHeadings(content)` で見出し抽出を担当（`extractHeadings` を移設）。
  - これにより `App` は「コンテナの組み立て」と「ハンドラ配線」に専念できる。

## データフローと Props 設計

- 現状は親 -> 子の一方向データフローで分かりやすい。一方で、`App` から渡すコールバックが多く、モーダル/パネル側が CRUD 詳細を知る必要がある。
- 改善案: モーダル/パネルには「アクションを抽象化したハンドラ」を渡す（例: `onDelete(id)` は維持しつつ、内部での確認ダイアログは親側または共通コンポーネントに寄せる）。

## 再利用/UI 一貫性

- 共通化候補:
  - `IconButton`（サイズ/色/無効時スタイル/ツールチップ）
  - `ModalHeader` / `PanelHeader` / `Overlay`
  - `ConfirmDialog`（削除確認の共通ダイアログ）
  - 日付/時刻の表示ユーティリティ（`formatDateTimeJP`）
- これらを `components/common/` にまとめると、見た目と操作性の一貫性が出る。

## アクセシビリティ/国際化（粒度に関連する補足）

- アイコンのみのボタン（×, 📷, 🕰️, 🗑️ 等）には `aria-label` を付与したい。
- 見出しリスト/ドキュメントリストは `role="list"`/`role="listitem"` の検討や `button`/`a` に適切なキーボード操作を整備すると良い。
- 一部の日本語文字列に文字化けが見られるため、文字コード・ファイル保存設定の統一を推奨（UTF-8 with BOM などプロジェクト方針で統一）。

## 段階的リファクタ手順（提案）

1) 共通 UI 抽出
   - `components/common/{IconButton, ModalHeader, Overlay}.tsx` を追加
   - 既存 `Sidebar`/`DocumentList`/`SnapshotList` から共通化

2) リストアイテム分割
   - `DocumentListItem` と `SnapshotListItem` を作成し各リストから分離

3) App の UI 分離
   - `HeaderBar` を新設し、ボタン群・タイトル入力・保存表示を委譲

4) カスタムフック導入
   - `useHeadings(content)` を導入して `extractHeadings` を移動
   - 次に `useUndoRedo`, `useDocuments`, `useSnapshots`, `useAutoSave` を段階導入

5) 仕上げ
   - 日付フォーマットのユーティリティ化
   - 主要ボタンへ `aria-label` 付与とキーボード操作確認

## 参考のディレクトリ例（最終形イメージ）

```
src/
  components/
    common/
      IconButton.tsx
      ModalHeader.tsx
      Overlay.tsx
    Editor/
      Editor.tsx
    Sidebar/
      Sidebar.tsx
      HeadingItem.tsx
    Documents/
      DocumentListModal.tsx
      DocumentList.tsx
      DocumentListItem.tsx
    Snapshots/
      SnapshotListPanel.tsx
      SnapshotList.tsx
      SnapshotListItem.tsx
    HeaderBar/
      HeaderBar.tsx
  hooks/
    useHeadings.ts
    useUndoRedo.ts
    useDocuments.ts
    useSnapshots.ts
    useAutoSave.ts
  utils/
    date.ts
    db.ts
    undoRedo.ts
```

## リスクとトレードオフ

- 分割によりファイル数が増えるため、小規模プロジェクトではオーバーエンジニアリングに見える可能性がある。段階導入で、重複が多い箇所から抽出していくのが現実的。
- カスタムフック化はテスト容易性と見通し向上に寄与する一方、抽象化の境界が曖昧だと返って複雑になるため、機能単位（ドキュメント・スナップショット・Undo/Redo・オートセーブ・見出し抽出）で切るのが無難。

---

全体として、責務のまとまりは良く、最小限の分割でも十分運用可能です。今後機能拡張や UI バリエーションが増える前提で、上記の再利用コンポーネント化とカスタムフック化を順に進めることを推奨します。

## App を薄くするためのアーキテクチャ提案（バックエンド/認証対応）

### 目標

- App.tsx は「Providers とルーティングの組み立て」に限定し、機能ロジックは各 feature に閉じ込める。
- データ源（IndexedDB → 将来の HTTP API）を差し替え可能な抽象化を導入。
- 認証（トークン管理/ログイン状態）をグローバル Provider で一元化。
- データ取得・キャッシュはライブラリ（TanStack Query など）導入を前提に最適化可能に。

### レイヤ構成（推奨）

- app（グローバルな土台）
  - Providers: `AuthProvider`, `RepositoryProvider`, `QueryProvider`（任意）
  - Router: `AppRouter`（ページ遷移/パネル表示のルーティング制御）
- features（機能縦切り）
  - `documents`, `snapshots`, `editor`, `auth` などの単位で、UI/ロジック/サービスを内包
- shared（横断ユーティリティ/共通 UI）
  - `components/common`, `lib/apiClient`, `lib/date`, `lib/storage`, `ui` など

### データアクセスの抽象化（Repository/Port 方式）

- インターフェース（Port）を先に定義し、実装（Adapter）を差し替え。

```
// 例: src/shared/repositories/documents.ts
export interface DocumentsRepository {
  getAll(): Promise<Document[]>
  getById(id: number): Promise<Document | undefined>
  save(doc: Document): Promise<number>
  delete(id: number): Promise<void>
}

// IndexedDB 実装: src/infra/idb/documentsRepo.ts
// HTTP 実装:     src/infra/http/documentsRepo.ts
```

- 依存の注入: `RepositoryProvider` で現在の実装を Context 経由で供給。
  - 開発時は IndexedDB 実装、本番は HTTP 実装へスイッチ可能（環境変数/設定で切替）。

### 認証の導入ポイント

- `AuthProvider`（`useAuth()`）で以下を提供:
  - `user`, `isAuthenticated`, `login(credentials)`, `logout()`
  - トークン保管（`localStorage` など）と `apiClient` への付与/更新（インターセプタ）
- `apiClient`（`fetch` ラッパ or Axios）でベース URL、ヘッダ、エラーハンドリングを統一。
- ルーティングガード（`<PrivateRoute />`）で未認証時はログイン画面に誘導。

### データフェッチ/キャッシュ戦略

- TanStack Query（任意）を採用すると、以下が簡素化:
  - キャッシュ、リフェッチ、エラー/ローディング管理、楽観的更新
  - `useDocumentsQuery`, `useSnapshotsQuery`, `useSaveDocumentMutation` など
- 未導入の場合でも、`useDocuments`/`useSnapshots` フック内でリトライ・同期待ち・ローカルキャッシュを実装可能。

### App.tsx の最終像（薄いコンテナ）

- 役割: Providers のラップ + Router 設置のみ。

```
// src/app/App.tsx（イメージ）
export default function App() {
  return (
    <AuthProvider>
      <RepositoryProvider>
        <QueryProvider>
          <AppRouter />
        </QueryProvider>
      </RepositoryProvider>
    </AuthProvider>
  )
}
```

### ルーティング/ページ分割

- `src/app/router/AppRouter.tsx`（React Router）
  - `/` → `EditorPage`（エディタ本体 + Sidebar）
  - `/documents` → `DocumentsPage`（一覧/新規）
  - `/snapshots/:docId` → `SnapshotsPanel`（サイドパネル or モーダル）
- ページは「機能フック + プレゼンテーション」の薄いコンテナとし、UI 部品は features 内の components を再利用。

### Undo/Redo とオートセーブの配置

- Undo/Redo: `editor` feature の `useUndoRedo` として完結（グローバルで持たない）。
- オートセーブ: `useAutoSave(content, title, docId)` を `EditorPage` 側で利用し、保存先は Repository に委譲。
  - 将来の HTTP 保存でもフックは不変（内部が Repository 経由で差し替わる）。

### 推奨ディレクトリ例（拡張版）

```
src/
  app/
    App.tsx
    router/AppRouter.tsx
    providers/{AuthProvider,RepositoryProvider,QueryProvider}.tsx
  features/
    editor/
      components/Editor.tsx
      hooks/{useUndoRedo,useEditorKeybinds}.ts
      pages/EditorPage.tsx
    documents/
      components/{DocumentList,DocumentListItem,DocumentListModal}.tsx
      hooks/useDocuments.ts
      pages/DocumentsPage.tsx
    snapshots/
      components/{SnapshotList,SnapshotListItem,SnapshotListPanel}.tsx
      hooks/useSnapshots.ts
    auth/
      components/{LoginForm}.tsx
      hooks/useAuth.ts
  infra/
    http/{apiClient.ts,documentsRepo.ts,snapshotsRepo.ts,authRepo.ts}
    idb/{documentsRepo.ts,snapshotsRepo.ts}
  shared/
    repositories/{documents.ts,snapshots.ts,auth.ts}
    components/common/{IconButton,ModalHeader,Overlay}.tsx
    utils/{date.ts}
```

### 段階的移行計画

1) Repository 抽象導入
   - 既存 `utils/db.ts` の関数群を `idb` 実装として移設し、`DocumentsRepository`/`SnapshotsRepository` の形に合わせる。
   - `RepositoryProvider` を作成し、`useDocuments`/`useSnapshots` で利用。

2) フック/ページ分割
   - `extractHeadings` → `useHeadings`、Undo/Redo → `useUndoRedo`、保存 → `useAutoSave`。
   - `EditorPage` を新設し、App から UI/状態を段階的に移動。

3) 共通 UI 抽出（前節の提案を流用）
   - `Overlay/ModalHeader/IconButton` を `shared/components/common` へ。

4) 認証導入準備
   - `AuthProvider` と `apiClient` を先に用意（まだログインはダミー実装で可）。
   - `PrivateRoute` でルートをラップ。

5) HTTP 実装追加
   - `infra/http/*Repo.ts` を追加し、環境変数で `RepositoryProvider` の実装を切替。
   - 将来的に SSR/CSR の切替やオフライン対応（idb フォールバック）もこの層で吸収可能。

### トレードオフ

- 層/ファイルは増えるが、機能追加時の変更範囲が明確になり、App は恒常的に薄く保てる。
- React Query 等の導入は学習コストがあるが、同期/キャッシュ/楽観更新の恩恵が大きい。最小構成から導入可。
