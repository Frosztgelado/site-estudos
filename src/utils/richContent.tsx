import React from 'react';
import { BookOpen, Flame, ShieldAlert, Scale } from 'lucide-react';
import { StudyImage } from '../components/StudyImage';

/**
 * Renderizador didatico seguro (sem dangerouslySetInnerHTML) para blocos de estudo.
 * Suporta: titulos (#, ##, ###), negrito (**), italico (*), formulas/codigo (`...` e $$...$$),
 * tabelas Markdown, listas numeradas/marcadores, imagens ![alt](url) e callouts semanticos:
 *   > [TEORIA] ...
 *   > [PROCEDIMENTO] ...
 *   > [NORMA] ...
 */

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-[#F8FAFC]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[#1C212B] border border-[#2D3442] font-mono text-[0.9em] text-orange-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

interface RichContentProps {
  content: string;
}

export const RichContentRenderer: React.FC<RichContentProps> = ({ content }) => {
  const lines = content.split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Formula block $$ ... $$
    if (trimmed.startsWith('$$')) {
      const formulaLines: string[] = [];
      if (trimmed.endsWith('$$') && trimmed.length > 4) {
        formulaLines.push(trimmed.slice(2, -2).trim());
        i++;
      } else {
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          formulaLines.push(lines[i]);
          i++;
        }
        i++;
      }
      nodes.push(
        <div
          key={`formula-${i}`}
          className="my-5 px-5 py-4 rounded-lg bg-[#12161E] border border-[#262B36] overflow-x-auto"
        >
          <div className="text-[11px] font-mono text-slate-400 mb-1.5 tracking-wide">
            Equação / Expressão Técnica
          </div>
          <div className="font-mono text-base sm:text-lg text-orange-200 tracking-wide whitespace-pre-wrap">
            {formulaLines.join('\n')}
          </div>
        </div>
      );
      continue;
    }

    // Semantic Callouts (> [TEORIA], > [PROCEDIMENTO], > [NORMA], or generic >)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const combined = quoteLines.join('\n');
      let variant: 'theory' | 'procedure' | 'norm' | 'note' = 'note';
      let cleaned = combined;

      if (combined.startsWith('[TEORIA]')) {
        variant = 'theory';
        cleaned = combined.replace('[TEORIA]', '').trim();
      } else if (combined.startsWith('[PROCEDIMENTO]')) {
        variant = 'procedure';
        cleaned = combined.replace('[PROCEDIMENTO]', '').trim();
      } else if (combined.startsWith('[NORMA]')) {
        variant = 'norm';
        cleaned = combined.replace('[NORMA]', '').trim();
      }

      const config = {
        theory: {
          label: 'Fundamentação Teórica e Científica',
          icon: BookOpen,
          border: 'border-sky-500/30',
          bg: 'bg-sky-950/20',
          titleColor: 'text-sky-300',
        },
        procedure: {
          label: 'Procedimento Operacional e Segurança',
          icon: ShieldAlert,
          border: 'border-orange-500/35',
          bg: 'bg-orange-950/25',
          titleColor: 'text-orange-300',
        },
        norm: {
          label: 'Enquadramento Normativo',
          icon: Scale,
          border: 'border-red-500/35',
          bg: 'bg-red-950/20',
          titleColor: 'text-red-300',
        },
        note: {
          label: 'Observação Técnica',
          icon: Flame,
          border: 'border-[#2D3442]',
          bg: 'bg-[#141820]',
          titleColor: 'text-slate-200',
        },
      }[variant];

      const Icon = config.icon;
      nodes.push(
        <div
          key={`callout-${i}`}
          className={`my-5 p-4 sm:p-5 rounded-lg border ${config.border} ${config.bg}`}
        >
          <div className={`flex items-center gap-2 text-xs font-semibold mb-2 ${config.titleColor}`}>
            <Icon className="w-4 h-4 shrink-0" />
            <span>{config.label}</span>
          </div>
          <div className="text-[15px] leading-relaxed text-slate-200 space-y-2">
            {cleaned.split('\n').map((qLine, idx) => (
              <p key={idx}>{renderInline(qLine)}</p>
            ))}
          </div>
        </div>
      );
      continue;
    }

    // Markdown Table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseRow = (row: string) =>
        row
          .split('|')
          .slice(1, -1)
          .map((cell) => cell.trim());

      const headers = parseRow(tableLines[0]);
      const dataRows = tableLines.slice(2).map(parseRow);

      nodes.push(
        <div key={`table-${i}`} className="my-6 overflow-x-auto rounded-lg border border-[#262B36]">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#161A22] border-b border-[#262B36]">
              <tr>
                {headers.map((h, idx) => (
                  <th key={idx} className="px-4 py-3 font-semibold text-slate-200 whitespace-nowrap">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202530] bg-[#101319]">
              {dataRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#171B24] transition-colors">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-3 text-slate-300 tabular-nums align-top">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h3 key={`h3-${i}`} className="text-lg font-semibold text-white mt-7 mb-2.5 tracking-tight">
          {renderInline(trimmed.slice(4))}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      nodes.push(
        <h2
          key={`h2-${i}`}
          className="text-xl sm:text-2xl font-bold text-white mt-9 mb-3 pb-2 border-b border-[#222732] tracking-tight"
        >
          {renderInline(trimmed.slice(3))}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      nodes.push(
        <h2 key={`h1-${i}`} className="text-2xl font-bold text-white mt-9 mb-4 tracking-tight">
          {renderInline(trimmed.slice(2))}
        </h2>
      );
      i++;
      continue;
    }

    // Embedded Image ![alt](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const [, altText, imgUrl] = imgMatch;
      nodes.push(
        <figure key={`img-${i}`} className="my-6 rounded-lg overflow-hidden border border-[#262B36] bg-[#12161E]">
          <StudyImage url={imgUrl} caption={altText} altFallback="Ilustração técnica" />
          {altText && (
            <figcaption className="px-4 py-2.5 text-xs text-slate-400 border-t border-[#222732]">
              {altText}
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // Unordered List
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="my-4 space-y-2 pl-5 list-disc marker:text-orange-500 text-slate-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed pl-1">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered List
    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ''));
        i++;
      }
      nodes.push(
        <ol key={`ol-${i}`} className="my-4 space-y-2 pl-5 list-decimal marker:text-orange-400 marker:font-mono text-slate-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed pl-1">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Horizontal Rule
    if (trimmed === '---' || trimmed === '***') {
      nodes.push(<hr key={`hr-${i}`} className="my-8 border-[#222732]" />);
      i++;
      continue;
    }

    // Paragraph
    nodes.push(
      <p key={`p-${i}`} className="my-4 text-[16px] leading-[1.72] text-slate-200">
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return <div className="max-w-[72ch]">{nodes}</div>;
};
