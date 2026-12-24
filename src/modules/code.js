/**
 * Code Module
 * Turndown plugin that converts code blocks and inline code.
 *
 * Works on the plain text of the elements, as Markdown syntax (e.g. from links
 * or syntax highlighting) would show up literally inside of code.
 */

// language-js, lang-js and highlight-source-js (GitHub)
const LANGUAGE_PATTERN =
  /(?:^|\s)(?:(?:language|lang)-([^\s]+)|highlight-(?:source|text)-([\w+#]+))/;

/**
 * @param {TurndownService} turndownService - Turndown instance to extend
 */
export function code(turndownService) {
  turndownService.addRule("codeBlock", {
    filter: "pre",
    replacement: function (content, node) {
      const text = getText(node)
        .replace(/^(?:[ \t]*\n)+/, "") // Keep the indentation of the first line
        .trimEnd();
      const fence = getDelimiter(text, 3);

      return `\n\n${fence}${getLanguage(node)}\n${text}\n${fence}\n\n`;
    },
  });

  turndownService.addRule("inlineCode", {
    filter: (node) =>
      node.nodeName === "CODE" && node.parentNode.nodeName !== "PRE",
    replacement: (content, node) => inlineCode(getText(node)),
  });
}

/**
 * @param {string} text - Plain text
 * @returns {string} - Markdown code span or empty string
 */
export function inlineCode(text) {
  const line = text.replace(/\s*\n\s*/g, " ");
  if (!line.trim()) return "";

  const delimiter = getDelimiter(line, 1);
  const padding = /^`|`$/.test(line) ? " " : "";

  return delimiter + padding + line + padding + delimiter;
}

/**
 * Returns backticks that don't collide with the ones in the text
 * @param {string} text - Text to be wrapped
 * @param {number} minLength - Minimum number of backticks
 * @returns {string} - Delimiter
 */
function getDelimiter(text, minLength) {
  const lengths = (text.match(/`+/g) || []).map((run) => run.length);

  if (minLength === 1) {
    let length = 1;
    while (lengths.includes(length)) length++;
    return "`".repeat(length);
  }

  return "`".repeat(Math.max(minLength, ...lengths.map((n) => n + 1)));
}

/**
 * @param {HTMLElement} node - The code or pre element
 * @returns {string} - Text content with <br> as line breaks
 */
function getText(node) {
  const clone = node.cloneNode(true);

  for (const br of Array.from(clone.querySelectorAll("br"))) {
    br.parentNode.replaceChild(br.ownerDocument.createTextNode("\n"), br);
  }

  return clone.textContent;
}

/**
 * Extracts the language from the class names of a code block
 * @param {HTMLPreElement} pre - The pre element
 * @returns {string} - Language identifier or empty string
 */
function getLanguage(pre) {
  for (const element of [pre.querySelector("code"), pre, pre.parentNode]) {
    const match = (element?.className || "").match(LANGUAGE_PATTERN);
    if (match) return match[1] || match[2];
  }

  return "";
}
