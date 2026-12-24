# Paste to Markdown

Converts HTML to Markdown. Paste anywhere on the page or enter HTML manually.

Uses [Turndown](https://github.com/mixmark-io/turndown) for conversion and [Prettier](https://prettier.io/) for formatting.

Supports GitHub Flavored Markdown: strikethrough and task lists (via the [Turndown GFM plugin](https://github.com/mixmark-io/turndown-plugin-gfm)), code blocks and tables. The first row of a table is always used as its header. Tables that are only used for layout are converted to paragraphs.

## Usage

```bash
npm install
npm run dev
```

## Tests

```bash
npm test
```
