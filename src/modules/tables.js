/**
 * Tables Module
 * Turndown plugin that converts HTML tables to GFM tables.
 *
 * Replaces the table rules of turndown-plugin-gfm, which keep tables without
 * <th>/<thead> as raw HTML and break rows when cells contain block elements
 * (e.g. <p>, as produced by Word, Pages or TextEdit).
 */

import { inlineCode } from "./code.js";

const MAX_SPAN = 1000; // Same limit as in the HTML specification

const SEPARATORS = { left: ":--", center: ":-:", right: "--:" };

/**
 * @param {TurndownService} turndownService - Turndown instance to extend
 */
export function tables(turndownService) {
  // Turndown converts children first, so by the time a table is converted the
  // Markdown of all its cells is available here.
  const markdownByNode = new WeakMap();

  // As blocks, cells of layout tables simply become paragraphs
  turndownService.addRule("tableCell", {
    filter: ["th", "td", "caption"],
    replacement: function (content, node) {
      markdownByNode.set(node, content);
      return `\n\n${content}\n\n`;
    },
  });

  turndownService.addRule("table", {
    filter: "table",
    replacement: function (content, node) {
      if (isLayoutTable(node)) return `\n\n${content}\n\n`;

      const caption = Array.from(node.children).find(
        (child) => child.nodeName === "CAPTION",
      );
      const table = renderTable(getGrid(node), (cell) =>
        toCellText(markdownByNode.get(cell) || ""),
      );

      return `\n\n${markdownByNode.get(caption) || ""}\n\n${table}\n\n`;
    },
  });
}

/**
 * Checks if a table only positions content or can't be expressed in Markdown
 * @param {HTMLTableElement} table - The table element
 * @returns {boolean} - True if the table structure should be dropped
 */
function isLayoutTable(table) {
  return (
    /^(presentation|none)$/i.test(table.getAttribute("role") || "") ||
    table.querySelectorAll("table").length > 0 ||
    table.querySelectorAll("th, td").length === 1
  );
}

/**
 * Resolves colspan and rowspan so that every cell ends up in its real column
 * @param {HTMLTableElement} table - The table element
 * @returns {Array<Array<HTMLTableCellElement|null>>} - Equally long rows, with
 *   null for positions that are empty or covered by a spanning cell
 */
function getGrid(table) {
  const rows = Array.from(table.rows);
  const grid = rows.map(() => []);
  let width = 0;

  rows.forEach((row, y) => {
    let x = 0;

    for (const cell of Array.from(row.cells)) {
      while (grid[y][x] !== undefined) x++;

      const colspan = getSpan(cell, "colspan");
      const rowspan = Math.min(getSpan(cell, "rowspan"), rows.length - y);

      for (let dy = 0; dy < rowspan; dy++) {
        for (let dx = 0; dx < colspan; dx++) {
          grid[y + dy][x + dx] ??= null;
        }
      }

      grid[y][x] = cell;
      // Only count columns in which a cell starts, as colspan="100" is
      // commonly used for "full width"
      width = Math.max(width, x + 1);
      x += colspan;
    }
  });

  return grid
    .filter((row) => row.some(Boolean))
    .map((row) => Array.from({ length: width }, (_, x) => row[x] ?? null));
}

/**
 * @param {HTMLTableCellElement} cell - The table cell
 * @param {string} attribute - "colspan" or "rowspan"
 * @returns {number} - Valid span, 1 by default
 */
function getSpan(cell, attribute) {
  const span = parseInt(cell.getAttribute(attribute), 10);
  return span > 0 ? Math.min(span, MAX_SPAN) : 1;
}

/**
 * Renders the grid. GFM requires a header, so the first row is always used.
 * @param {Array<Array<HTMLTableCellElement|null>>} grid - Rows of cells
 * @param {function(HTMLTableCellElement): string} getText - Cell renderer
 * @returns {string} - GFM table or empty string
 */
function renderTable(grid, getText) {
  if (!grid.length) return "";

  const [header, ...body] = grid.map((row) =>
    row.map((cell) => (cell ? getText(cell) : "")),
  );
  const separator = grid[0].map((cell) => SEPARATORS[getAlign(cell)] || "---");

  return [header, separator, ...body]
    .map((row) => `| ${row.join(" | ")} |`)
    .join("\n");
}

/**
 * @param {HTMLTableCellElement|null} cell - The table cell
 * @returns {string} - Alignment set on the cell itself or empty string
 */
function getAlign(cell) {
  if (!cell) return "";

  const style = cell.getAttribute("style") || "";
  const [, align] = style.match(/(?:^|;)\s*text-align\s*:\s*(\w+)/i) || [];

  return (align || cell.getAttribute("align") || "").toLowerCase();
}

/**
 * Reduces Markdown to what is allowed in a GFM table cell: a single line of
 * inline content without unescaped pipes
 * @param {string} markdown - Markdown of the cell content
 * @returns {string} - Single line of Markdown
 */
function toCellText(markdown) {
  return markdown
    .replace(/^[ \t]*(`{3,}).*\n([\s\S]*?)\n[ \t]*\1$/gm, (_, fence, code) =>
      code.split("\n").map(inlineCode).filter(Boolean).join("\n"),
    )
    .replace(/^#{1,6} +/gm, "")
    .trim()
    .replace(/\s*\n\s*/g, "<br>")
    .replace(/\|/g, "\\|");
}
