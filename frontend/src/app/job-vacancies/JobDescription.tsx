import type { ReactNode } from "react";

// Deskripsi lowongan dari backend berupa teks bebas. Struktur yang memang ada di teks
// (paragraf, baris berpoin, judul pendek berakhiran titik dua) ditampilkan apa adanya;
// tidak ada daftar Tanggung Jawab/Kualifikasi yang dikarang.
const BULLET = /^\s*(?:[-*•▪◦·]|\d{1,2}[.)])\s+/;

function isHeading(line: string) {
  const text = line.trim();
  return text.length > 1 && text.length <= 60 && text.endsWith(":") && !BULLET.test(text);
}

export function JobDescription({ text }: { text: string }) {
  const blocks = text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").filter((line) => line.trim()))
    .filter((lines) => lines.length > 0);

  const nodes: ReactNode[] = [];
  blocks.forEach((lines, blockIndex) => {
    let items: string[] = [];
    let paragraph: string[] = [];
    const flushList = () => {
      if (items.length === 0) return;
      nodes.push(
        <ul key={`${blockIndex}-ul-${nodes.length}`}>
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>,
      );
      items = [];
    };
    const flushParagraph = () => {
      if (paragraph.length === 0) return;
      nodes.push(
        <p className="jv-description-text" key={`${blockIndex}-p-${nodes.length}`}>
          {paragraph.join("\n")}
        </p>,
      );
      paragraph = [];
    };

    for (const line of lines) {
      if (BULLET.test(line)) {
        flushParagraph();
        items.push(line.replace(BULLET, "").trim());
      } else if (isHeading(line)) {
        flushParagraph();
        flushList();
        nodes.push(<h4 key={`${blockIndex}-h-${nodes.length}`}>{line.trim().slice(0, -1)}</h4>);
      } else {
        flushList();
        paragraph.push(line.trim());
      }
    }
    flushParagraph();
    flushList();
  });

  return <div className="jv-description">{nodes}</div>;
}
