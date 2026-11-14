"use client";

import { Fragment, type CSSProperties, type ReactNode } from "react";

/**
 * A small markdown renderer for the `design.md` preview.
 *
 * The generated documents are structured markdown — headings, tables, code
 * fences and lists — so this covers exactly that subset. It builds React
 * elements rather than HTML strings, which keeps the preview free of any
 * `dangerouslySetInnerHTML`.
 */

type Block =
	| { kind: "heading"; level: number; text: string }
	| { kind: "paragraph"; text: string }
	| { kind: "list"; ordered: boolean; items: string[] }
	| { kind: "code"; lang: string; code: string }
	| { kind: "table"; headers: string[]; aligns: CSSProperties["textAlign"][]; rows: string[][] }
	| { kind: "quote"; lines: string[] }
	| { kind: "rule" };

function isBlockStart(line: string): boolean {
	const trimmed = line.trim();
	if (!trimmed) return true;
	if (trimmed.startsWith("```")) return true;
	if (/^#{1,6}\s/.test(trimmed)) return true;
	if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) return true;
	if (/^>\s?/.test(trimmed)) return true;
	if (/^[-*+]\s/.test(trimmed)) return true;
	if (/^\d+\.\s/.test(trimmed)) return true;
	if (trimmed.startsWith("|") && trimmed.includes("|")) return true;
	return false;
}

function splitRow(row: string): string[] {
	return row
		.trim()
		.replace(/^\|/, "")
		.replace(/\|$/, "")
		.split("|")
		.map((cell) => cell.trim());
}

export function parseBlocks(markdown: string): Block[] {
	const lines = markdown.split("\n");
	const blocks: Block[] = [];
	let i = 0;

	while (i < lines.length) {
		const line = lines[i];
		const trimmed = line.trim();

		if (!trimmed) {
			i++;
			continue;
		}

		// Fenced code block
		if (trimmed.startsWith("```")) {
			const lang = trimmed.slice(3).trim();
			const code: string[] = [];
			i++;
			while (i < lines.length && !lines[i].trim().startsWith("```")) {
				code.push(lines[i]);
				i++;
			}
			if (i < lines.length) i++;
			blocks.push({ kind: "code", lang, code: code.join("\n") });
			continue;
		}

		// Horizontal rule
		if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
			blocks.push({ kind: "rule" });
			i++;
			continue;
		}

		// Heading
		const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
		if (heading) {
			blocks.push({
				kind: "heading",
				level: heading[1].length,
				text: heading[2].trim(),
			});
			i++;
			continue;
		}

		// Blockquote
		if (/^>\s?/.test(trimmed)) {
			const quote: string[] = [];
			while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
				quote.push(lines[i].trim().replace(/^>\s?/, ""));
				i++;
			}
			blocks.push({ kind: "quote", lines: quote });
			continue;
		}

		// Table
		if (trimmed.startsWith("|") && trimmed.includes("|")) {
			const tableLines: string[] = [];
			while (
				i < lines.length &&
				lines[i].trim().startsWith("|") &&
				lines[i].includes("|")
			) {
				tableLines.push(lines[i].trim());
				i++;
			}
			if (tableLines.length >= 2) {
				const headers = splitRow(tableLines[0]);
				const aligns = splitRow(tableLines[1]).map((cell): CSSProperties["textAlign"] => {
					if (cell.startsWith(":") && cell.endsWith(":")) return "center";
					if (cell.endsWith(":")) return "right";
					return "left";
				});
				const rows = tableLines
					.slice(2)
					.map(splitRow)
					.filter((cells) => cells.length > 0);
				blocks.push({ kind: "table", headers, aligns, rows });
			}
			continue;
		}

		// Lists
		if (/^[-*+]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)) {
			const ordered = /^\d+\.\s/.test(trimmed);
			const items: string[] = [];
			while (i < lines.length) {
				const candidate = lines[i].trim();
				const matches = ordered
					? /^\d+\.\s+(.*)$/.exec(candidate)
					: /^[-*+]\s+(.*)$/.exec(candidate);
				if (!matches) break;
				items.push(matches[1]);
				i++;
			}
			blocks.push({ kind: "list", ordered, items });
			continue;
		}

		// Paragraph — everything up to the next block-level construct.
		const paragraph: string[] = [];
		while (i < lines.length && !isBlockStart(lines[i])) {
			paragraph.push(lines[i].trim());
			i++;
		}
		if (paragraph.length) {
			blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
		} else {
			// Defensive: never spin on a line we cannot classify.
			i++;
		}
	}

	return blocks;
}

const INLINE_PATTERN =
	/(\*\*\*.+?\*\*\*|\*\*.+?\*\*|\*[^*]+?\*|~~.+?~~|`[^`]+`|\[[^\]]+\]\([^)]+\))/;

/** Renders inline markdown (bold, italic, code, links, strikethrough). */
export function renderInline(text: string): ReactNode[] {
	const nodes: ReactNode[] = [];
	let rest = text;
	let key = 0;

	while (rest.length > 0) {
		const match = rest.match(INLINE_PATTERN);
		if (!match || match.index === undefined) {
			nodes.push(<Fragment key={`t${key++}`}>{rest}</Fragment>);
			break;
		}
		if (match.index > 0) {
			nodes.push(
				<Fragment key={`t${key++}`}>{rest.slice(0, match.index)}</Fragment>,
			);
		}
		const token = match[0];
		const t = key++;

		if (token.startsWith("***") && token.endsWith("***")) {
			nodes.push(
				<strong key={t}>
					<em>{token.slice(3, -3)}</em>
				</strong>,
			);
		} else if (token.startsWith("**") && token.endsWith("**")) {
			nodes.push(<strong key={t}>{token.slice(2, -2)}</strong>);
		} else if (token.startsWith("*") && token.endsWith("*")) {
			nodes.push(<em key={t}>{token.slice(1, -1)}</em>);
		} else if (token.startsWith("~~") && token.endsWith("~~")) {
			nodes.push(<del key={t}>{token.slice(2, -2)}</del>);
		} else if (token.startsWith("`") && token.endsWith("`")) {
			nodes.push(<code key={t}>{token.slice(1, -1)}</code>);
		} else {
			const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
			if (link) {
				const href = link[2];
				const external = /^https?:\/\//i.test(href);
				nodes.push(
					<a
						key={t}
						href={href}
						{...(external
							? { target: "_blank", rel: "noopener noreferrer" }
							: {})}
					>
						{link[1]}
					</a>,
				);
			} else {
				nodes.push(<Fragment key={t}>{token}</Fragment>);
			}
		}

		rest = rest.slice(match.index + token.length);
	}

	return nodes;
}

export function MarkdownPreview({ content }: { content: string }) {
	const blocks = parseBlocks(content);

	return (
		<div className="doc-preview">
			{blocks.map((block, index) => {
				switch (block.kind) {
					case "heading": {
						const Tag = `h${Math.min(block.level, 4)}` as "h1";
						return (
							<Tag key={index} className={`doc-preview__h${block.level}`}>
								{renderInline(block.text)}
							</Tag>
						);
					}
					case "paragraph":
						return (
							<p key={index} className="doc-preview__p">
								{renderInline(block.text)}
							</p>
						);
					case "list": {
						const items = block.items.map((item, itemIndex) => (
							<li key={itemIndex}>{renderInline(item)}</li>
						));
						return block.ordered ? (
							<ol key={index} className="doc-preview__list">
								{items}
							</ol>
						) : (
							<ul key={index} className="doc-preview__list">
								{items}
							</ul>
						);
					}
					case "code":
						return (
							<pre key={index} className="doc-preview__code">
								{block.lang ? (
									<span className="doc-preview__code-lang">{block.lang}</span>
								) : null}
								<code>{block.code}</code>
							</pre>
						);
					case "table":
						return (
							<div key={index} className="doc-preview__table-wrap">
								<table className="doc-preview__table">
									<thead>
										<tr>
											{block.headers.map((header, cellIndex) => (
												<th
													key={cellIndex}
													style={{ textAlign: block.aligns[cellIndex] ?? "left" }}
												>
													{renderInline(header)}
												</th>
											))}
										</tr>
									</thead>
									<tbody>
										{block.rows.map((row, rowIndex) => (
											<tr key={rowIndex}>
												{row.map((cell, cellIndex) => (
													<td
														key={cellIndex}
														style={{
															textAlign: block.aligns[cellIndex] ?? "left",
														}}
													>
														{renderInline(cell)}
													</td>
												))}
											</tr>
										))}
									</tbody>
								</table>
							</div>
						);
					case "quote":
						return (
							<blockquote key={index} className="doc-preview__quote">
								{block.lines.map((line, lineIndex) => (
									<p key={lineIndex}>{renderInline(line)}</p>
								))}
							</blockquote>
						);
					case "rule":
						return <hr key={index} className="doc-preview__rule" />;
					default:
						return null;
				}
			})}
		</div>
	);
}
