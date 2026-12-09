import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

/**
 * Generates a realistic 2-page Uzbek sample PDF ("azizjonslayd.pdf") in memory
 * so users can immediately test anchor-text placement before/after/replace and cloning.
 */
export async function createSamplePdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  const [regularResp, boldResp] = await Promise.all([
    fetch('./fonts/DejaVuSans.ttf'),
    fetch('./fonts/DejaVuSans-Bold.ttf'),
  ]);
  const regularBytes = new Uint8Array(await regularResp.arrayBuffer());
  const boldBytes = new Uint8Array(await boldResp.arrayBuffer());

  const fontRegular = await doc.embedFont(regularBytes, { subset: true });
  const fontBold = await doc.embedFont(boldBytes, { subset: true });

  const page1 = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page1.getSize();

  // Header rule
  page1.drawRectangle({
    x: 48,
    y: height - 108,
    width: width - 96,
    height: 1.5,
    color: rgb(0.11, 0.31, 0.85),
  });

  page1.drawText('RASMIY HUJJAT — SHARTNOMA', {
    x: 48,
    y: height - 76,
    size: 18,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });

  page1.drawText('Toshkent shahri', {
    x: 48,
    y: height - 96,
    size: 10.5,
    font: fontRegular,
    color: rgb(0.39, 0.45, 0.55),
  });

  // Key anchor line 1: "Nusxa —" with open space after it
  page1.drawText('Nusxa —', {
    x: 420,
    y: height - 76,
    size: 12,
    font: fontBold,
    color: rgb(0.11, 0.31, 0.85),
  });

  // Document details
  page1.drawText('Hujjat nomi: Azizjon Slayd taqdimot materiallari', {
    x: 48,
    y: height - 154,
    size: 12,
    font: fontRegular,
    color: rgb(0.06, 0.09, 0.16),
  });

  page1.drawText('Ro‘yxat raqami:', {
    x: 48,
    y: height - 182,
    size: 12,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });

  page1.drawText('Sana: 09.12.2026', {
    x: 48,
    y: height - 210,
    size: 12,
    font: fontRegular,
    color: rgb(0.06, 0.09, 0.16),
  });

  // Body paragraph
  const paragraphs = [
    '1. Umumiy qoidalar: Ushbu hujjat bir nechta nusxada tayyorlanadi va har bir',
    'nusxaga alohida tartib raqami beriladi. Fayl nomi ham nusxa raqamiga mos',
    'ravishda avtomatik saqlanadi (masalan: azizjonslayd-1.pdf, azizjonslayd-2.pdf).',
    '',
    '2. Joylashtirish: Tanlangan matndan oldin yoki keyin avtomatik raqam qo‘yish',
    'orqali barcha klonlangan fayllar bir xil tartibda rasmiylashtiriladi.',
  ];

  let cursorY = height - 268;
  for (const line of paragraphs) {
    if (line) {
      page1.drawText(line, {
        x: 48,
        y: cursorY,
        size: 11,
        font: fontRegular,
        color: rgb(0.2, 0.25, 0.33),
      });
    }
    cursorY -= 20;
  }

  // Signature block with anchor text
  page1.drawRectangle({
    x: 48,
    y: 165,
    width: width - 96,
    height: 1,
    color: rgb(0.88, 0.91, 0.94),
  });

  page1.drawText('Mas’ul shaxs: ______________________', {
    x: 48,
    y: 132,
    size: 11.5,
    font: fontRegular,
    color: rgb(0.06, 0.09, 0.16),
  });

  page1.drawText('Klon №', {
    x: 420,
    y: 132,
    size: 11.5,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });

  // Page 2
  const page2 = doc.addPage([595.28, 841.89]);
  page2.drawText('ILOVA VARAQ — QO‘SHIMCHA MA’LUMOT', {
    x: 48,
    y: height - 76,
    size: 15,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  page2.drawText('Nusxa —', {
    x: 420,
    y: height - 76,
    size: 12,
    font: fontBold,
    color: rgb(0.11, 0.31, 0.85),
  });
  page2.drawText('Ushbu ikkinchi sahifa ham barcha sahifalarga raqam qo‘yish rejimini sinash uchun.', {
    x: 48,
    y: height - 130,
    size: 11,
    font: fontRegular,
    color: rgb(0.2, 0.25, 0.33),
  });

  return await doc.save();
}
