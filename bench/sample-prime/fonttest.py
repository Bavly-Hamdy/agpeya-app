# -*- coding: utf-8 -*-
from docx import Document
from docx.shared import Pt, Mm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

BODY = ("لِيتَراءَفَ اللهُ علينا وليُبارِكْنا، وليُنير بوجهِهِ علينا ويَرحَمْنا. "
        "لِتُعرَفْ فى الأرضِ طريقُكَ، وفى جميعِ الأُممِ خلاصُكَ. "
        "فَلتُعتَرِفْ لكَ الشُّعوبُ يا اللهُ، فَلتُعتَرِفْ لكَ الشُّعوبُ كُلُّها. "
        "لِتَفرَحِ الأُممُ وتَبتَهِجْ، لأنَّكَ تدينُ الشُّعوبَ بالإستقامةِ وتَهدى الأُممَ فى الأرضِ.")
TITLE = "لِيتَراءَفَ اللهُ علينا"

def el(tag, **a):
    e = OxmlElement(tag)
    for k, v in a.items():
        e.set(qn("w:" + k), v)
    return e

def add(doc, text, font, size, bold=False, color="1B1510"):
    p = doc.add_paragraph()
    p._p.get_or_add_pPr().append(el("w:bidi"))
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = Pt(size * 2.0)
    r = p.add_run(text)
    r.font.size = Pt(size); r.font.bold = bold
    r.font.color.rgb = RGBColor.from_string(color)
    rPr = r._element.get_or_add_rPr()
    rf = el("w:rFonts")
    for a in ("ascii","hAnsi","cs","eastAsia"):
        rf.set(qn("w:"+a), font)
    rPr.insert(0, rf)
    rPr.append(el("w:szCs", val=str(int(size*2))))
    rPr.append(el("w:rtl", val="1"))
    return p

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Mm(210), Mm(297)
for m in ("top_margin","bottom_margin","left_margin","right_margin"):
    setattr(sec, m, Mm(18))
for font, size in (("Amiri",15),("Amiri",16),("Noto Naskh Arabic",15),("Noto Naskh Arabic",16),("Scheherazade New",15)):
    p = doc.add_paragraph(); p._p.get_or_add_pPr().append(el("w:bidi"))
    r = p.add_run(f"{font} {size}pt"); r.font.size = Pt(9)
    add(doc, BODY, font, size)
doc.add_paragraph()
for font in ("Aref Ruqaa","Amiri","Noto Naskh Arabic"):
    p = doc.add_paragraph(); p._p.get_or_add_pPr().append(el("w:bidi"))
    r = p.add_run(f"TITLE {font}"); r.font.size = Pt(9)
    add(doc, TITLE, font, 22, bold=True, color="5B1622")
doc.save("fonttest.docx")
