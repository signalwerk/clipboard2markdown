import { test } from "node:test";
import assert from "node:assert/strict";
import { convertHtmlToMarkdown } from "../src/modules/converter.js";

/** Asserts the Markdown of some HTML, given as lines */
function converts(name, html, ...lines) {
  test(name, () => {
    assert.equal(convertHtmlToMarkdown(html), lines.join("\n"));
  });
}

// Tables

converts(
  "table without header cells and with paragraphs in cells",
  `<table><tbody>
    <tr><td><p><b>A</b><b></b></p></td><td><p>B</p></td></tr>
    <tr><td><p>1</p><p>2</p></td><td><p><br></p></td></tr>
  </tbody></table>`,
  "| **A** | B |",
  "| --- | --- |",
  "| 1<br>2 |  |",
);

converts(
  "rowspan and colspan keep cells in their column",
  `<table>
    <tr><th>A</th><th>B</th><th>C</th></tr>
    <tr><td rowspan="2">x</td><td>1</td><td>2</td></tr>
    <tr><td>3</td><td>4</td></tr>
    <tr><td colspan="2">y</td><td>5</td></tr>
  </table>`,
  "| A | B | C |",
  "| --- | --- | --- |",
  "| x | 1 | 2 |",
  "|  | 3 | 4 |",
  "| y |  | 5 |",
);

converts(
  "header is padded to the widest row",
  `<table><tr><td>T</td></tr><tr><td>1</td><td>2</td></tr></table>`,
  "| T |  |",
  "| --- | --- |",
  "| 1 | 2 |",
);

converts(
  "invalid and oversized spans, empty rows",
  `<table><tr></tr><tr><td colspan="-3">a</td><td>b</td></tr><tr><td colspan="100">c</td></tr></table>`,
  "| a | b |",
  "| --- | --- |",
  "| c |  |",
);

converts(
  "column alignment",
  `<table><tr><th align="right">A</th><th style="color:red; text-align: center">B</th></tr><tr><td>1</td><td>2</td></tr></table>`,
  "| A | B |",
  "| --: | :-: |",
  "| 1 | 2 |",
);

converts(
  "pipes, headings and code blocks in cells",
  `<table><caption>a|b</caption><tr><th><h3>A</h3></th><th>B</th></tr><tr><td><code>x|y</code></td><td><pre>#1 | 2\n3</pre></td></tr></table>`,
  "a|b",
  "",
  "| A | B |",
  "| --- | --- |",
  "| `x\\|y` | `#1 \\| 2`<br>`3` |",
);

converts(
  "nested tables drop the outer layout table",
  `<table><tr><td>Intro</td><td><table><tr><td>A</td><td>B</td></tr><tr><td>1</td><td>2</td></tr></table></td></tr></table>`,
  "Intro",
  "",
  "| A | B |",
  "| --- | --- |",
  "| 1 | 2 |",
);

converts(
  "single cell and empty tables",
  `<table><tr><td><p>a</p><p>b</p></td></tr></table><table></table>`,
  "a",
  "",
  "b",
);

// Code

converts(
  "code block with language, indentation, <br> and backticks",
  `<pre><code class="hljs language-c++">\n  a<br>\`\`\`\nb\n</code></pre>`,
  "````c++",
  "  a",
  "```",
  "b",
  "````",
);

converts(
  "GitHub code block",
  `<div class="highlight highlight-source-js"><pre><span>let</span> a</pre></div>`,
  "```js",
  "let a",
  "```",
);

converts(
  "inline code uses plain text and safe delimiters",
  `<p><code><a href="https://example.com">a_b</a></code> <code>\`x\`</code> <code>a\`\`b</code></p>`,
  "`a_b` `` `x` `` `a``b`",
);
