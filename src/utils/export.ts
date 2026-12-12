import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { StoryContent, YearbookContent } from '../services/data/types';

export async function downloadElementAsPng(element: HTMLElement, fileName: string): Promise<void> {
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: '#FAF8F2',
  });
  const link = document.createElement('a');
  link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadStoryAsPdf(story: StoryContent, circleName: string): Promise<void> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;

  const paintBg = () => {
    pdf.setFillColor(250, 248, 242);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  paintBg();
  pdf.setDrawColor(198, 167, 107);
  pdf.setLineWidth(1);
  pdf.line(margin, 56, pageWidth - margin, 56);

  pdf.setFont('times', 'normal');
  pdf.setFontSize(11);
  pdf.setTextColor(120, 47, 64);
  pdf.text(`${circleName}  ·  ${story.tone} Edition`, margin, 82);

  pdf.setFont('times', 'bold');
  pdf.setFontSize(28);
  pdf.setTextColor(37, 77, 60);
  const titleLines = pdf.splitTextToSize(story.title, maxWidth);
  pdf.text(titleLines, margin, 126);

  let y = 126 + titleLines.length * 32 + 8;
  pdf.setFont('times', 'italic');
  pdf.setFontSize(13);
  pdf.setTextColor(90, 90, 90);
  const subLines = pdf.splitTextToSize(story.subtitle, maxWidth);
  pdf.text(subLines, margin, y);
  y += subLines.length * 18 + 24;

  pdf.setDrawColor(237, 230, 218);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 30;

  for (const section of story.sections) {
    if (y > pageHeight - 130) {
      pdf.addPage();
      paintBg();
      y = 72;
    }
    pdf.setFont('times', 'bold');
    pdf.setFontSize(16);
    pdf.setTextColor(37, 37, 37);
    const hLines = pdf.splitTextToSize(section.heading, maxWidth);
    pdf.text(hLines, margin, y);
    y += hLines.length * 22 + 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    pdf.setTextColor(55, 55, 55);
    const bLines = pdf.splitTextToSize(section.body, maxWidth);
    for (const line of bLines) {
      if (y > pageHeight - 60) {
        pdf.addPage();
        paintBg();
        y = 72;
      }
      pdf.text(line, margin, y);
      y += 16;
    }
    y += 22;
  }

  pdf.setFont('times', 'italic');
  pdf.setFontSize(10);
  pdf.setTextColor(120, 110, 95);
  pdf.text('Together, Again — Keepsake Archive', margin, pageHeight - 36);

  pdf.save(`${slugify(story.title)}.pdf`);
}

export async function downloadYearbookAsPdf(yb: YearbookContent, circleName: string): Promise<void> {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const margin = 64;
  const maxW = w - margin * 2;

  const palette =
    yb.template === 'Forest Editorial'
      ? { bg: [37, 77, 60], fg: [250, 248, 242], accent: [198, 167, 107] }
      : yb.template === 'Burgundy Scrapbook'
        ? { bg: [120, 47, 64], fg: [250, 248, 242], accent: [198, 167, 107] }
        : { bg: [250, 248, 242], fg: [37, 37, 37], accent: [37, 77, 60] };

  const paintPage = (isCover = false) => {
    const bg = isCover ? palette.bg : [250, 248, 242];
    pdf.setFillColor(bg[0], bg[1], bg[2]);
    pdf.rect(0, 0, w, h, 'F');
    pdf.setDrawColor(198, 167, 107);
    pdf.setLineWidth(1);
    pdf.rect(28, 28, w - 56, h - 56);
  };

  // Page 1: Cover
  paintPage(true);
  pdf.setTextColor(palette.fg[0], palette.fg[1], palette.fg[2]);
  pdf.setFont('times', 'normal');
  pdf.setFontSize(13);
  pdf.text(circleName, w / 2, h / 2 - 64, { align: 'center' });
  pdf.setFont('times', 'bold');
  pdf.setFontSize(42);
  pdf.text(pdf.splitTextToSize(yb.title, maxW), w / 2, h / 2 - 8, { align: 'center' });
  pdf.setFont('times', 'italic');
  pdf.setFontSize(15);
  pdf.text(yb.subtitle, w / 2, h / 2 + 64, { align: 'center' });

  // Page 2: Intro
  pdf.addPage();
  paintPage(false);
  pdf.setTextColor(37, 77, 60);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(26);
  pdf.text('Our Introduction', margin, 98);
  pdf.setTextColor(50, 50, 50);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(13);
  pdf.text(pdf.splitTextToSize(yb.intro, maxW), margin, 146);

  // Page 3: Member Highlights
  pdf.addPage();
  paintPage(false);
  pdf.setTextColor(37, 77, 60);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(26);
  pdf.text('Member Highlights', margin, 98);
  let y = 148;
  for (const m of yb.memberHighlights) {
    pdf.setFont('times', 'bold');
    pdf.setFontSize(15);
    pdf.setTextColor(120, 47, 64);
    pdf.text(m.nickname, margin, y);
    y += 18;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(12);
    pdf.setTextColor(55, 55, 55);
    const lines = pdf.splitTextToSize(m.highlight, maxW);
    pdf.text(lines, margin, y);
    y += lines.length * 16 + 18;
    if (y > h - 80) break;
  }

  // Page 4: Favourite Memories
  pdf.addPage();
  paintPage(false);
  pdf.setTextColor(37, 77, 60);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(26);
  pdf.text('Favourite Memories', margin, 98);
  y = 148;
  for (const fm of yb.favouriteMemories) {
    pdf.setFont('times', 'bold');
    pdf.setFontSize(15);
    pdf.setTextColor(37, 37, 37);
    pdf.text(fm.title, margin, y);
    y += 18;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(12);
    pdf.setTextColor(65, 65, 65);
    const lines = pdf.splitTextToSize(fm.note, maxW);
    pdf.text(lines, margin, y);
    y += lines.length * 16 + 18;
    if (y > h - 80) break;
  }

  // Page 5: Funny Moments & Messages
  pdf.addPage();
  paintPage(false);
  pdf.setTextColor(37, 77, 60);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(26);
  pdf.text('Funny Moments & Special Messages', margin, 98);
  y = 146;
  for (const f of yb.funnyMoments) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(12);
    pdf.setTextColor(50, 50, 50);
    const lines = pdf.splitTextToSize(`• ${f}`, maxW);
    pdf.text(lines, margin, y);
    y += lines.length * 16 + 10;
  }
  y += 14;
  for (const sm of yb.specialMessages) {
    if (y > h - 80) break;
    pdf.setFont('times', 'italic');
    pdf.setFontSize(12);
    pdf.setTextColor(120, 47, 64);
    const lines = pdf.splitTextToSize(`"${sm.message}" — ${sm.from}`, maxW);
    pdf.text(lines, margin, y);
    y += lines.length * 16 + 12;
  }

  // Page 6: Closing
  pdf.addPage();
  paintPage(true);
  pdf.setTextColor(palette.fg[0], palette.fg[1], palette.fg[2]);
  pdf.setFont('times', 'italic');
  pdf.setFontSize(22);
  pdf.text(pdf.splitTextToSize(yb.closingMessage, maxW - 100), w / 2, h / 2 - 10, {
    align: 'center',
  });
  pdf.setFont('times', 'normal');
  pdf.setFontSize(11);
  pdf.text('Together, Again', w / 2, h - 64, { align: 'center' });

  pdf.save(`${slugify(yb.title)}.pdf`);
}

function slugify(str: string): string {
  return (
    str
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'together-again-keepsake'
  );
}
