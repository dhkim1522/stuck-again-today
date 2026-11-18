"""웹 UI용 글꼴 묶음을 다시 만든다. Python 환경에 fonttools[woff]가 필요하다."""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / "src/assets/fonts"
PRETENDARD = FONTS / "PretendardVariable.woff2"
GALMURI = ROOT / "docs/pixel/fonts/Galmuri14.woff2"


def make_subset(source, filename, family, chars):
    font = TTFont(source, recalcTimestamp=False)
    points = sorted({ord(char) for char in chars} & font.getBestCmap().keys())
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_legacy = True
    options.name_languages = ["*"]
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=points)
    sub.subset(font)
    postscript = family.replace(" ", "")
    names = {1: family, 3: postscript, 4: family, 6: postscript, 16: family, 21: family, 25: postscript}
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    font.save(FONTS / filename)
    return points


def ranges(points):
    pairs = [(points[0], points[0])]
    for point in points[1:]:
        start, end = pairs[-1]
        if end + 1 == point:
            pairs[-1] = start, point
        else:
            pairs.append((point, point))
    return ", ".join(f"U+{a:X}-{b:X}" if a != b else f"U+{a:X}" for a, b in pairs)


def face(family, filename, weight, points=None):
    rule = f"@font-face {{ font-family: {family}; src: url('../assets/fonts/{filename}') format('woff2'); font-style: normal; font-weight: {weight}; font-display: swap;"
    if points:
        rule += f"\n  unicode-range: {ranges(points)};"
    return f"{rule} }}\n"


def main():
    # 제목 외에 처음 시작 화면에서 이름을 입력하기 전에 보이는 UI 문구.
    entrance = set("직장인 주식 인생이름이 뭐예요?여섯 글자까지출근하기")
    entrance.update(chr(point) for point in range(32, 127))
    common = set("★☆₩±−→▲▼·…")
    for directory in ("src/ui", "src/data"):
        for path in (ROOT / directory).glob("*.ts*"):
            if not path.name.endswith(".test.ts"):
                common.update(path.read_text(encoding="utf-8"))

    # 전체 글꼴은 입력명이나 소식에 묶음 밖의 글자가 나타날 때만 내려받는다.
    lobby = make_subset(PRETENDARD, "GameUI-Start.woff2", "SAT UI Start", entrance)
    interface = make_subset(PRETENDARD, "GameUI-Common.woff2", "SAT UI Common", common - entrance)
    make_subset(GALMURI, "GameUI-Title.woff2", "SAT Pixel Title", "오늘도 물렸다")
    stylesheet = "/* subset-ui-fonts.py가 만든 글꼴 정의. */\n"
    stylesheet += face("GameUI", PRETENDARD.name, "100 900")
    stylesheet += face("GameUI", "GameUI-Common.woff2", "100 900", interface)
    stylesheet += face("GameUI", "GameUI-Start.woff2", "100 900", lobby)
    stylesheet += face("G14Title", "GameUI-Title.woff2", "400")
    (ROOT / "src/ui/fontSubsets.css").write_text(stylesheet, encoding="utf-8")


if __name__ == "__main__":
    main()
