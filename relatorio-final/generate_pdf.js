#!/usr/bin/env node
/**
 * Gerador de PDF a partir de Markdown (sem dependências externas).
 * Uso: node generate_pdf.js [entrada.md] [saida.pdf]
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const inputMd = path.resolve(process.argv[2] || path.join(__dirname, 'relatorio-final.md'));
const outputPdf = path.resolve(process.argv[3] || path.join(__dirname, 'relatorio-final.pdf'));
const baseDir = path.dirname(inputMd);

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseInline(text) {
  // Links: [text](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  // Inline code: `code`
  text = text.replace(/`([^`]+)`/g, (_, code) => `<code>${escapeHtml(code)}</code>`);
  // Bold + Italic: ***text***
  text = text.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold: **text**
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic: *text* or _text_
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return text;
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  let html = '';
  let inCodeBlock = false;
  let codeLang = '';
  let codeBuffer = [];
  let listStack = []; // [{ type: 'ul'|'ol', indent: number }]
  let paragraphBuffer = [];

  function flushParagraph() {
    if (paragraphBuffer.length > 0) {
      html += `<p>${parseInline(paragraphBuffer.join('\n'))}</p>\n`;
      paragraphBuffer = [];
    }
  }

  function closeListsToIndent(targetIndent) {
    while (listStack.length > 0 && listStack[listStack.length - 1].indent >= targetIndent) {
      const popped = listStack.pop();
      html += `</${popped.type}>\n`;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Fenced code blocks
    if (line.trim().startsWith('```')) {
      flushParagraph();
      closeListsToIndent(0);
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = line.trim().slice(3).trim();
        codeBuffer = [];
      } else {
        inCodeBlock = false;
        html += `<pre><code class="language-${codeLang}">${escapeHtml(codeBuffer.join('\n'))}</code></pre>\n`;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Blank line
    if (line.trim() === '') {
      flushParagraph();
      // Only close lists if the next non-empty line is NOT a list item
      let nextNonEmpty = '';
      for (let j = i + 1; j < lines.length; j++) {
        if (lines[j].trim() !== '') {
          nextNonEmpty = lines[j];
          break;
        }
      }
      if (!/^(\s*)([-*]|\d+\.)\s+/.test(nextNonEmpty)) {
        closeListsToIndent(0);
      }
      continue;
    }

    // Raw HTML block (e.g., <p align="center">, <img ...>, </p>)
    if (/^\s*<\/?(p|div|img|br|table|thead|tbody|tr|td|th|hr|blockquote)/i.test(line)) {
      flushParagraph();
      closeListsToIndent(0);
      // Resolve relative image paths (./img/... or ../img/...) to file:// URLs
      const resolvedLine = line.replace(/src="((?:\.\.?\/)?img\/[^"]+)"/g, (_, relPath) => {
        let absImg = path.resolve(baseDir, relPath);
        if (!fs.existsSync(absImg)) {
          absImg = path.resolve(baseDir, '..', relPath.replace(/^\.\//, ''));
        }
        return `src="file://${absImg}"`;
      });
      html += resolvedLine + '\n';
      continue;
    }

    // Horizontal rule
    if (/^---+\s*$/.test(line.trim())) {
      flushParagraph();
      closeListsToIndent(0);
      html += '<hr />\n';
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      closeListsToIndent(0);
      const level = headingMatch[1].length;
      html += `<h${level}>${parseInline(headingMatch[2])}</h${level}>\n`;
      continue;
    }

    // Lists (unordered - or *, ordered 1.)
    const ulMatch = line.match(/^(\s*)[-*]\s+(.*)$/);
    const olMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (ulMatch || olMatch) {
      flushParagraph();
      const isOl = Boolean(olMatch);
      const match = ulMatch || olMatch;
      const indent = match[1].length + 1;
      const content = match[2];
      const listType = isOl ? 'ol' : 'ul';

      // If there's an existing list at the same indent and same type, reuse it instead of closing it!
      while (
        listStack.length > 0 &&
        (listStack[listStack.length - 1].indent > indent ||
          (listStack[listStack.length - 1].indent === indent &&
            listStack[listStack.length - 1].type !== listType))
      ) {
        const popped = listStack.pop();
        html += `</${popped.type}>\n`;
      }

      if (listStack.length === 0 || listStack[listStack.length - 1].indent < indent) {
        listStack.push({ type: listType, indent });
        html += `<${listType}>\n`;
      }

      html += `<li>${parseInline(content)}</li>\n`;
      continue;
    }

    // Default paragraph line (preserve trailing double-space as <br>)
    const processedLine = line.endsWith('  ')
      ? line.slice(0, -2) + '<br />'
      : line;
    paragraphBuffer.push(processedLine);
  }

  flushParagraph();
  closeListsToIndent(0);
  return html;
}

const mdContent = fs.readFileSync(inputMd, 'utf8');
const bodyHtml = markdownToHtml(mdContent);

const fullHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório Final - Laboratório de Software Livre</title>
  <style>
    @page {
      size: A4;
      margin: 12mm 14mm 12mm 14mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 8.6pt;
      line-height: 1.36;
      color: #1f2328;
      margin: 0;
      padding: 0;
    }
    h1 {
      font-size: 14pt;
      margin-top: 0;
      margin-bottom: 4pt;
      padding-bottom: 3pt;
      border-bottom: 2px solid #d0d7de;
      color: #0d1117;
    }
    h2 {
      font-size: 11pt;
      margin-top: 8pt;
      margin-bottom: 3pt;
      padding-bottom: 2pt;
      border-bottom: 1px solid #d8dee4;
      color: #0d1117;
      page-break-after: avoid;
    }
    h3 {
      font-size: 9.5pt;
      margin-top: 6pt;
      margin-bottom: 2pt;
      color: #1f2328;
      page-break-after: avoid;
    }
    p {
      margin-top: 0;
      margin-bottom: 4pt;
      text-align: justify;
    }
    p[align="center"] {
      text-align: center;
      margin: 5pt 0;
      page-break-inside: avoid;
    }
    .page-break {
      page-break-before: always;
    }
    .gallery-card {
      background: #f8f9fb;
      border: 1px solid #e1e4e8;
      border-radius: 6px;
      padding: 6pt 8pt;
      margin: 5pt 0 9pt 0;
      page-break-inside: avoid;
    }
    .gallery-caption {
      font-size: 8pt;
      color: #57606a;
      text-align: center;
      margin-top: 3pt;
      margin-bottom: 0;
    }
    ul, ol {
      margin-top: 1pt;
      margin-bottom: 4pt;
      padding-left: 14pt;
    }
    li {
      margin-bottom: 1.5pt;
      text-align: justify;
    }
    code {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 8pt;
      background-color: #f3f4f6;
      padding: 1pt 3pt;
      border-radius: 3px;
      color: #24292f;
    }
    pre {
      background-color: #f6f8fa;
      border: 1px solid #d0d7de;
      border-radius: 5px;
      padding: 5pt 8pt;
      white-space: pre-wrap;
      word-break: break-word;
      margin: 4pt 0 6pt 0;
      page-break-inside: avoid;
    }
    pre code {
      background: none;
      padding: 0;
      font-size: 7.8pt;
    }
    a {
      color: #0969da;
      text-decoration: none;
    }
    hr {
      border: 0;
      border-top: 1px solid #d8dee4;
      margin: 10pt 0;
    }
    img {
      max-width: 100%;
      height: auto;
      border-radius: 4px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.12);
      margin: 4pt;
    }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;

const tempHtml = path.join(baseDir, '.relatorio-temp.html');
fs.writeFileSync(tempHtml, fullHtml, 'utf8');

const edgeBin = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';

try {
  execFileSync(edgeBin, [
    '--headless',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${outputPdf}`,
    `file://${tempHtml}`
  ], { stdio: 'ignore' });
  console.log(`✅ PDF gerado com sucesso em: ${outputPdf}`);
} finally {
  if (fs.existsSync(tempHtml)) {
    fs.unlinkSync(tempHtml);
  }
}
