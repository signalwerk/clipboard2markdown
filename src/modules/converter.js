/**
 * Converter Module
 * Handles HTML to Markdown conversion using Turndown
 */

import TurndownService from "turndown";
import { strikethrough, taskListItems } from "turndown-plugin-gfm";
import { code } from "./code.js";
import { tables } from "./tables.js";

/**
 * Creates and configures a Turndown service instance
 * @returns {TurndownService} - Configured Turndown instance
 */
function createTurndownService() {
  const turndownService = new TurndownService({
    headingStyle: "atx",
    hr: "---",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    fence: "```",
    emDelimiter: "_",
    strongDelimiter: "**",
    linkStyle: "inlined",
    linkReferenceStyle: "full",
  });

  // GitHub Flavored Markdown, with our own handling of code and tables
  turndownService.use([strikethrough, taskListItems, code, tables]);

  // Remove script and style tags
  turndownService.remove(["script", "style", "noscript"]);

  return turndownService;
}

// Create singleton instance
const turndownService = createTurndownService();

/**
 * Converts HTML to Markdown
 * @param {string} html - HTML string to convert
 * @returns {string} - Converted Markdown string
 */
export function convertHtmlToMarkdown(html) {
  if (!html || typeof html !== "string") {
    throw new Error("Invalid HTML input: expected a non-empty string");
  }

  return turndownService.turndown(html);
}

/**
 * Checks if a string contains valid HTML
 * @param {string} str - String to check
 * @returns {boolean} - True if string contains HTML tags
 */
export function isValidHtml(str) {
  if (!str || typeof str !== "string") {
    return false;
  }

  // Check for basic HTML tag pattern
  const htmlTagPattern = /<\/?[a-z][\s\S]*>/i;
  return htmlTagPattern.test(str);
}
