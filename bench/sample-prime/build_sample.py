# -*- coding: utf-8 -*-
"""باكر — نموذج إعادة النسخ: المزمور ٦٦ (أصغر وحدة كاملة في الساعة)."""
from docx import Document
from docx.shared import Pt, Mm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

PAPER, INK, INK3 = "FBF6EA", "1B1510", "6D6151"
OXBLOOD, GOLD_SOFT, GOLD_INK = "5B1622", "D9C08A", "8A6A22"
ON_OXBLOOD = "F8EED8"
DISPLAY, TEXT, UI, LATIN = "Aref Ruqaa", "Amiri", "Noto Sans Arabic", "EB Garamond"

KICKER = "مزمور ٦٦"
TITLE  = "لِيتَراءَفَ اللهُ علينا"
BODY = (
    "لِيتَراءَفَ اللهُ عَلَيْنَا وليُبارِكْنا، وليُنير بوجهِهِ عَلَيْنَا ويَرْحَمْنا. "
    "لِتُعْرَفْ فى الأَرْضِ طَريقُكَ، وفى جَميعِ الأُمَمِ خَلاصُكَ. "
    "فَلْتَعْتَرِفْ لَكَ الشُّعوبُ يا اللهُ، فَلْتَعْتَرِفْ لَكَ الشُّعوبُ كُلُّها. "
    "لِتَفْرَحِ الأَمَمُ وتَبْتَهِجْ، لأَنَّكَ تَدينُ الشُّعوبَ بِالإِسْتَقامَةِ وتَهْدى الأُمَمَ فى الأَرْضِ. "
    "فَلْتَعْتَرِفْ لَكَ الشُّعوبُ يا اللهُ، فَلْتَعْتَرِفْ لَكَ الشُّعوبُ جَميعاً. "
    "الأَرْضُ أَعْطَتْ ثَمَرَتَها. فَليُبارِكْنا اللهُ إِلَهُنا. ليُبارِكْنا اللهُ. "
    "فَلْتَخْشَهُ جَميعُ أَقْطارِ الأَرْضِ. هَلِّيلويا."
)
BODY_EN = (
    "God shall pity us, and bless us; and make His face shine upon us and have mercy on us. "
    "That Your way may be known on the earth, Your salvation among all nations. "
    "Let the peoples, O God, give praise to You; let all the peoples give praise to You. "
    "Let the nations rejoice and exult, for You judge the peoples with equity, and guide nations on the earth. "
    "Let the peoples, O God, give praise to You; let all the peoples give praise to You. "
    "The earth has yielded its fruit. God, our God, shall bless us; and all the ends of the earth shall fear Him. "
    "Alleluia."
)
CONTENT_W = 170


def el(tag, **a):
    e = OxmlElement(tag)
    for k, v in a.items():
        e.set(qn("w:" + k), v)
    return e


PBDR_SUCC = ("w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap",
             "w:overflowPunct", "w:topLinePunct", "w:autoSpaceDE", "w:autoSpaceDN", "w:bidi",
             "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind", "w:contextualSpacing",
             "w:mirrorIndents", "w:suppressOverlap", "w:jc", "w:textDirection", "w:textAlignment",
             "w:textboxTightWrap", "w:outlineLvl", "w:divId", "w:cnfStyle", "w:rPr", "w:sectPr",
             "w:pPrChange")
BIDI_SUCC = PBDR_SUCC[10:]


def bidi(p, align=WD_ALIGN_PARAGRAPH.RIGHT):
    pPr = p._p.get_or_add_pPr()
    pPr.insert_element_before(el("w:bidi"), *BIDI_SUCC)
    p.alignment = align
    return p


def run(p, text, font, size, color=INK, bold=False, rtl=True):
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.font.color.rgb = RGBColor.from_string(color)
    r.font.bold = bold
    rPr = r._element.get_or_add_rPr()
    rf = el("w:rFonts")
    for a in ("ascii", "hAnsi", "cs", "eastAsia"):
        rf.set(qn("w:" + a), font)
    rPr.insert(0, rf)
    rPr.append(el("w:szCs", val=str(int(size * 2))))
    if bold:
        rPr.append(el("w:bCs", val="1"))
    if rtl:
        rPr.append(el("w:rtl", val="1"))
    return r


def rule(p, edge="bottom", color=GOLD_SOFT, sz="6", space="6"):
    pPr = p._p.get_or_add_pPr()
    bdr = pPr.find(qn("w:pBdr"))
    if bdr is None:
        bdr = OxmlElement("w:pBdr")
        pPr.insert_element_before(bdr, *PBDR_SUCC)
    bdr.append(el("w:" + edge, val="single", sz=sz, space=space, color=color))


def shade(cell, fill):
    cell._tc.get_or_add_tcPr().append(el("w:shd", val="clear", color="auto", fill=fill))


def cell_margins(cell, top=0, bottom=0, left=0, right=0):
    m = OxmlElement("w:tcMar")
    for name, val in (("top", top), ("bottom", bottom), ("start", left), ("end", right)):
        m.append(el("w:" + name, w=str(val), type="dxa"))
    cell._tc.get_or_add_tcPr().append(m)


def no_borders(table):
    b = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        b.append(el("w:" + edge, val="none", sz="0", space="0", color="auto"))
    table._tbl.tblPr.append(b)


doc = Document()
doc_el = doc.element.body.getparent()
bg = OxmlElement("w:background"); bg.set(qn("w:color"), PAPER)
doc_el.insert(0, bg)
settings = doc.settings.element
settings.insert(0, el("w:displayBackgroundShape"))
settings.insert(0, el("w:bidi"))

st = doc.styles["Normal"]
st.font.name = TEXT; st.font.size = Pt(16)
rpr = st.element.get_or_add_rPr()
rf = el("w:rFonts")
for a in ("ascii", "hAnsi", "cs", "eastAsia"):
    rf.set(qn("w:" + a), TEXT)
rpr.insert(0, rf)
rpr.append(el("w:rtl", val="1"))

sec = doc.sections[0]
sec.page_width, sec.page_height = Mm(210), Mm(297)
sec.top_margin, sec.bottom_margin = Mm(16), Mm(22)
sec.left_margin = sec.right_margin = Mm(20)
sec.footer_distance = Mm(11)
sec._sectPr.append(el("w:bidi"))

# ---------------------------------------------------------------- الترويسة
band = doc.add_table(rows=1, cols=1)
no_borders(band); band.alignment = WD_TABLE_ALIGNMENT.CENTER; band.autofit = False
cell = band.cell(0, 0); cell.width = Mm(CONTENT_W); band.columns[0].width = Mm(CONTENT_W)
shade(cell, OXBLOOD); cell_margins(cell, 280, 300, 200, 200)

p = cell.paragraphs[0]; bidi(p, WD_ALIGN_PARAGRAPH.CENTER)
p.paragraph_format.space_after = Pt(3)
run(p, "\u2626", "DejaVu Sans", 16, GOLD_SOFT)

p = cell.add_paragraph(); bidi(p, WD_ALIGN_PARAGRAPH.CENTER)
p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(3)
run(p, "صلاة باكر", DISPLAY, 24, ON_OXBLOOD, bold=True)

p = cell.add_paragraph(); bidi(p, WD_ALIGN_PARAGRAPH.CENTER)
p.paragraph_format.space_after = Pt(0)
run(p, "الساعة الأولى · ٦ صباحًا", UI, 9, GOLD_SOFT)

# ---------------------------------------------------------------- العنوان
p = doc.add_paragraph(); bidi(p, WD_ALIGN_PARAGRAPH.LEFT)
p.paragraph_format.space_before = Pt(30); p.paragraph_format.space_after = Pt(3)
run(p, KICKER, UI, 10, GOLD_INK, bold=True)

p = doc.add_paragraph(); bidi(p, WD_ALIGN_PARAGRAPH.LEFT)
p.paragraph_format.space_after = Pt(6)
run(p, TITLE, TEXT, 21, OXBLOOD, bold=True)

p = doc.add_paragraph(); bidi(p)
p.paragraph_format.space_after = Pt(16)
rule(p, "bottom", GOLD_SOFT, "6", "4")

# ---------------------------------------------------------------- النص
p = doc.add_paragraph(); bidi(p, WD_ALIGN_PARAGRAPH.JUSTIFY)
p.paragraph_format.line_spacing = Pt(32)
p.paragraph_format.space_after = Pt(0)
run(p, BODY, TEXT, 16, INK)

# ---------------------------------------------------------------- الترجمة
p = doc.add_paragraph(); bidi(p)
p.paragraph_format.space_before = Pt(26); p.paragraph_format.space_after = Pt(8)
rule(p, "bottom", GOLD_SOFT, "4", "4")

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
p.paragraph_format.line_spacing = Pt(17)
run(p, BODY_EN, LATIN, 10.5, INK3, rtl=False)

# ---------------------------------------------------------------- التذييل
from docx.enum.text import WD_TAB_ALIGNMENT
footer = sec.footer
fp = footer.paragraphs[0]
fp.style = doc.styles["Normal"]
fp.alignment = WD_ALIGN_PARAGRAPH.LEFT
fp.paragraph_format.space_before = Pt(0)
fp.paragraph_format.space_after = Pt(0)
rule(fp, "top", GOLD_SOFT, "6", "9")
fp.paragraph_format.tab_stops.clear_all()
fp.paragraph_format.tab_stops.add_tab_stop(Mm(CONTENT_W), WD_TAB_ALIGNMENT.RIGHT)

fld = el("w:fldSimple", instr=" PAGE ")
r_el = OxmlElement("w:r"); rPr = OxmlElement("w:rPr")
rf = el("w:rFonts")
for a in ("ascii", "hAnsi", "cs", "eastAsia"):
    rf.set(qn("w:" + a), UI)
rPr.append(rf)
rPr.append(el("w:sz", val="16")); rPr.append(el("w:szCs", val="16"))
rPr.append(el("w:color", val=INK3))
r_el.append(rPr)
t = OxmlElement("w:t"); t.text = "1"; r_el.append(t)
fld.append(r_el)
fp._p.append(fld)

run(fp, "\t", UI, 8, INK3, rtl=False)
run(fp, "الأجبية · صلاة باكر", UI, 8, INK3)

doc.save("baqar-psalm66.docx")
print("saved")
