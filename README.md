# Astro Starter Kit: Minimal

## Opusの作品ページ

- `src/content/opus/<id>.md` の先頭に一覧用の情報を、本文に作品紹介を書きます。Markdown本文から `/opus/<id>/` が生成されます。
- 専用の画面構成を使う作品は、同じMarkdownの先頭に `customPage: true` を指定し、`src/pages/opus/<id>.astro` にページを置きます。Web Synthがこの形です。作品専用のCSS・JS・映像は、そのページから読み込みます。
- 作品ページの冒頭を画像いっぱいにするには `fullBleed: true`、カードから作品そのものへ直接飛ばすには `direct: true`（`link` へ）を指定します。
- Markdownで作る下書きは `src/content/opus/drafts/` に置き、`slug` と `draft: true` を指定します。通常ビルドでは下書きとその画像を配信しません。shelfへの確認用ビルドは `OPUS_INCLUDE_DRAFTS=true npm run build -- --base /w/nattsu-signal-opus/` で下書きを含めます。下書きの画像は `src/assets/` 配下に置き、Markdownから相対パスで参照します。

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
