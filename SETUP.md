# TypeScript + GAS ローカル開発環境 構築手順書

本書は、Google Apps Script (GAS) を TypeScript で開発し、`clasp` を使ってローカルから管理・デプロイするための環境構築手順をまとめたものです。

---

## 1. 事前準備

### 1.1 Node.js のインストール
PCに Node.js がインストールされていることを確認してください。
```bash
node -v
npm -v
```

### 1.2 Google Apps Script API の有効化
ブラウザで以下の設定ページにアクセスし、Google Apps Script API を **「オン」** に変更してください。
[Google Apps Script User Settings](https://script.google.com/home/usersettings)
※これを忘れると、ローカルからのデプロイ（push）が拒否されます。

---

## 2. プロジェクトの初期設定

### 2.1 パッケージのインストール
プロジェクトのルートディレクトリで以下を実行して、必要なツールをインストールします。
```bash
# npmの初期化
npm init -y

# 必要なライブラリのインストール
npm install --save-dev @google/clasp typescript @types/google-apps-script
```

### 2.2 TypeScript 構成ファイル (`tsconfig.json`) の作成
プロジェクト直下に `tsconfig.json` を作成し、コンパイル設定を記述します。
```json
{
  "compilerOptions": {
    "lib": ["esnext"],
    "experimentalDecorators": true,
    "noImplicitAny": true,
    "moduleResolution": "node",
    "target": "ESNext",
    "module": "ESNext",
    "outDir": "dist",
    "types": ["google-apps-script"]
  },
  "include": ["src/**/*.ts"]
}
```

### 2.3 Clasp 設定ファイル (`.clasp.json`) の作成
`rootDir` を `dist` に設定します。
```json
{
  "scriptId": "YOUR_SCRIPT_ID",
  "rootDir": "dist"
}
```

---

## 3. 開発フローの設定

### 3.1 `package.json` のスクリプト編集
`package.json` の `scripts` 項目に以下を追加し、ビルドとプッシュを簡単に実行できるようにします。
```json
"scripts": {
  "login": "clasp login",
  "build": "tsc && cp src/appsscript.json dist/",
  "push": "npm run build && clasp push",
  "pull": "clasp pull",
  "open": "clasp open-script",
  "open:container": "clasp open-container",
  "watch": "tsc --watch & clasp push --watch"
}
```

### 3.2 ディレクトリ構成の作成
- `src/`: TypeScript (`.ts`) ファイルを配置
- `dist/`: コンパイル後の JavaScript (`.js`) ファイルが生成される場所
- `src/appsscript.json`: GASのマニフェストファイル。マニュアル作成時は `dist/` へコピーされるようにします。

---

## 4. 認証とデプロイ

### 4.1 Google ログイン
```bash
npm run login
```
ブラウザが起動するので、使用する Google アカウントでログイン・許可を行ってください。

### 4.2 スプレッドシートIDの設定（セキュリティ重要）
コード内にIDを直接書かず、GASの環境変数（スクリプトプロパティ）を使用します。

1. **GASエディタ**を開きます。
2. 左メニューの **「プロジェクトの設定」（歯車アイコン）** をクリックします。
3. 一番下の **「スクリプトプロパティを追加」** をクリックします。
4. 以下の情報を入力して保存します。
   - **プロパティ**: `SPREADSHEET_ID`
   - **値**: 操作したいスプレッドシートのID（URLの `/d/XXX/edit` のXXX部分）

### 4.3 ビルドとプッシュ
コードを修正した後は、以下のコマンドで GAS へ反映します。
```bash
npm run push
```
内部的に `tsc` によるコンパイルが走り、エラーがなければ `clasp push` が実行されます。

---

## 5. トラブルシューティング

- **「Permission denied」が出る**: 
  Apps Script API が「オン」になっているか再確認し、一度 `clasp logout` してから再度 `login` してください。
- **ファイルがアップロードされない**: 
  `.claspignore` を確認してください。また、`.clasp.json` の `rootDir` が正しいフォルダ（例: `dist`）を指しているか確認してください。
- **スクリプトでエラーが出る**:
  エディタ上の `main.gs`（コンパイル後のJavaScript）で、TypeScript固有の記法（型定義など）が残っていないか確認してください（正しくコンパイルされていれば消えているはずです）。
