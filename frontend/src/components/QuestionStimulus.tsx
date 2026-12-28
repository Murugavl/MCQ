import React from 'react';

interface QuestionStimulusProps {
  context?: string;
  imageUrl?: string;
  imageAlt?: string;
}

type ContextBlock =
  | { type: 'text'; content: string; isCaption?: boolean }
  | { type: 'table'; headers: string[]; rows: string[][] };

function parseTableRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  return trimmed
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(cells: string[]): boolean {
  return cells.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function parseLegacyTable(title: string, lines: string[]): ContextBlock | null {
  if (lines.length < 3) return null;

  const header = lines[0].split(/\s+/);
  const years = lines[0].match(/(?:^|\s)(\d{4})\s+(\d{4})$/);
  const valueColumnCount = years ? 2 : /\band\b/i.test(title) ? 2 : 1;
  const headers = years
    ? [header[0], years[1], years[2]]
    : valueColumnCount === 2
      ? [header[0], ...title.split(/\s+and\s+/i)]
      : [header[0], header.slice(1).join(' ')];

  if (headers.length !== valueColumnCount + 1) return null;

  const numericValue = /^(?:[₹$€£])?[-+]?\d[\d,]*(?:\.\d+)?%?$/;
  const rows: string[][] = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(/\s+/);
    if (cells.length <= valueColumnCount) return null;
    const values = cells.slice(-valueColumnCount);
    if (!values.every((value) => numericValue.test(value))) return null;
    rows.push([cells.slice(0, -valueColumnCount).join(' '), ...values]);
  }

  return rows.length > 0 ? { type: 'table', headers, rows } : null;
}

function parseLegacyContext(context: string): ContextBlock[] | null {
  const lines = context.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const tableStarts = lines
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => /^Table\s+\d+\s*:/i.test(line));

  if (tableStarts.length > 0) {
    const blocks: ContextBlock[] = [];
    for (let tableIndex = 0; tableIndex < tableStarts.length; tableIndex += 1) {
      const { line: title, index: start } = tableStarts[tableIndex];
      const end = tableStarts[tableIndex + 1]?.index ?? lines.length;
      const table = parseLegacyTable(title, lines.slice(start + 1, end));
      if (!table) return null;
      blocks.push({ type: 'text', content: title, isCaption: true }, table);
    }
    return blocks;
  }

  const table = parseLegacyTable(lines[0] ?? '', lines.slice(1));
  return table ? [{ type: 'text', content: lines[0], isCaption: true }, table] : null;
}

function parseContext(context: string): ContextBlock[] {
  const lines = context.split(/\r?\n/);
  const blocks: ContextBlock[] = [];
  let textLines: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const headers = parseTableRow(lines[index]);
    const separator = index + 1 < lines.length ? parseTableRow(lines[index + 1]) : null;

    if (headers && separator && isTableSeparator(separator)) {
      if (textLines.some((line) => line.trim())) {
        const content = textLines.join('\n').trim();
        blocks.push({
          type: 'text',
          content,
          isCaption: !content.includes('\n'),
        });
      }
      textLines = [];
      index += 2;
      const rows: string[][] = [];

      while (index < lines.length) {
        const row = parseTableRow(lines[index]);
        if (!row) break;
        rows.push(row);
        index += 1;
      }

      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    textLines.push(lines[index]);
    index += 1;
  }

  if (textLines.some((line) => line.trim())) {
    blocks.push({ type: 'text', content: textLines.join('\n').trim() });
  }
  return blocks.some((block) => block.type === 'table')
    ? blocks
    : parseLegacyContext(context) ?? blocks;
}

export const QuestionStimulus: React.FC<QuestionStimulusProps> = ({
  context,
  imageUrl,
  imageAlt,
}) => {
  if (!context && !imageUrl) return null;

  const contextBlocks = context ? parseContext(context) : [];

  return (
    <section
      aria-label="Shared question information"
      className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
    >
      <h2 className="text-sm font-semibold text-slate-700">Shared information</h2>
      {contextBlocks.map((block, index) =>
        block.type === 'text' ? (
          <div
            key={`text-${index}`}
            className={`whitespace-pre-wrap break-words text-sm leading-relaxed ${
              block.isCaption ? 'font-semibold text-slate-800' : 'text-slate-700'
            }`}
          >
            {block.content}
          </div>
        ) : (
          <div key={`table-${index}`} className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full border-collapse text-left text-sm">
              <thead className="bg-white text-slate-700">
                <tr>
                  {block.headers.map((header, headerIndex) => (
                    <th
                      key={headerIndex}
                      scope="col"
                      className="border border-slate-200 px-3 py-2.5 font-semibold"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white text-slate-700">
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="odd:bg-slate-50/70">
                    {block.headers.map((_, cellIndex) => (
                      <td
                        key={cellIndex}
                        className="border border-slate-200 px-3 py-2"
                      >
                        {row[cellIndex] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
      {imageUrl && (
        <img
          src={imageUrl}
          alt={imageAlt || 'Chart or diagram for this question set'}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="mx-auto max-h-[28rem] max-w-full object-contain"
        />
      )}
    </section>
  );
};
