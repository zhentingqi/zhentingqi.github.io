"""Convert the Notion page "Steps Towards Artificial Collective Intelligence" into its MDX blog post.

The text is carried over verbatim; only the markup changes. Used to re-sync the post after the
Notion page is edited:

  1. Fetch the page through the Notion connector with file URLs included, and save its `text`
     field to a file.
  2. python3 scripts/notion_post_to_mdx.py <saved text> \\
         content/blog/steps-towards-artificial-collective-intelligence.mdx \\
         steps-towards-artificial-collective-intelligence
  3. If any image or video changed, download it into public/blogs/<slug>/ (videos are re-encoded
     with ffmpeg and get a <name>.poster.jpg).

The title, description, date and tags below are specific to this post, and so is POST_REFS,
the cards that point to other posts on the site. Authors are written by
name; their affiliations and photos come from the profile library in content/people.toml.
"""
import json
import pathlib
import re
import sys
import tomllib

src, dest, slug = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = f"/blogs/{slug}"

raw = open(src, encoding="utf-8").read()
body = raw[raw.index("<content>") + len("<content>"): raw.rindex("</content>")]

# ---- inline wrappers that carry no content -------------------------------------------------
body = re.sub(r'<span discussion-urls="[^"]*">', "", body)
body = re.sub(r'<span color="[^"]*">', "", body)
body = body.replace("</span>", "")

authors = []


def plain(text):
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"</?[a-z]+>", "", text)
    text = text.replace("**", "").replace("\\$", "$")
    text = re.sub(r"\$([^$]*)\$", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def caption_md(line):
    line = re.sub(r"</?i>", "", line).strip()
    line = re.sub(r"^Figure (\d+)\.", r"**Figure \1.**", line)
    line = re.sub(r"^Figure (\d+) \(", r"**Figure \1** (", line)
    return line


def media_block(kind, name, caption):
    stem = name.rsplit(".", 1)[0]
    wide = ""  # every figure and video is set at the width of the text
    if kind == "image":
        alt = ""
        if caption:
            text = re.sub(r"^Figure \d+\S*\s*(\([^)]*\)\.?\s*)?", "", plain(caption))
            alt = text.split(". ")[0].rstrip(".")[:180]
        open_tag = f'<Figure src="{BASE}/{name}"{wide} numbered={{false}} alt={{{json.dumps(alt, ensure_ascii=False)}}}>'
        close_tag = "</Figure>"
    else:
        # The teaser is footage, not a diagram: it keeps its own background and just loops, with
        # no controls. The diagram videos loop too, but keep a progress bar for scrubbing.
        mode = " ambient photo" if stem == "teaser" else " controls"
        open_tag = f'<Video src="{BASE}/{name}" poster="{BASE}/{stem}.poster.jpg" loop{mode}{wide} numbered={{false}}>'
        close_tag = "</Video>"
    if not caption:
        return [open_tag[:-1] + " />", ""]
    return [open_tag, "", caption_md(caption), "", close_tag, ""]


lines = body.split("\n")
out = []
i = 0
media_re = re.compile(r'^<(image|video) source="notion-file-block://[^"]*?name=([^"&]+)" />$')

while i < len(lines):
    line = lines[i]
    s = line.strip()

    # authors line (first non-empty text line)
    if not authors and s and not s.startswith("<"):
        authors = [a.strip() for a in s.split(",")]
        i += 1
        continue

    if s in ("<p>", "</p>", "<ul>", "</ul>", '<table-of-contents color="gray" />'):
        i += 1
        continue
    if s == "<p />":
        out.append("")
        i += 1
        continue

    m = media_re.match(s)
    if m:
        kind, name = m.group(1), m.group(2)
        j = i + 1
        while j < len(lines) and not lines[j].strip():
            j += 1
        caption = None
        if j < len(lines) and lines[j].strip().startswith("<i>Figure"):
            caption = lines[j].strip()
            i = j
        out.extend(media_block(kind, name, caption))
        i += 1
        continue

    m = re.match(r'^<callout color="(\w+)">$', s)
    if m:
        tone = "aside" if m.group(1).startswith("blue") else "key"
        label = re.sub(r"</?i>", "", lines[i + 1].strip())
        out.extend([f'<Callout label="{label}" tone="{tone}">', ""])
        i += 2
        continue
    if s == "</callout>":
        out.extend(["", "</Callout>", ""])
        i += 1
        continue

    if s == "<li>":
        item = []
        i += 1
        while lines[i].strip() != "</li>":
            if lines[i].strip():
                item.append(lines[i].strip())
            i += 1
        out.append("- " + " ".join(item))
        i += 1
        continue

    # A line that is only a bold, hand-numbered title ("<b>1. Flocking behavior…</b>") is a
    # third-level heading. The site numbers headings itself, so the hand-written number goes.
    m = re.match(r"^<b>\d+\.\s+(.+?)\s*</b>$", s)
    if m:
        out.extend(["", f"#### {m.group(1)}", ""])
        i += 1
        continue

    if s == "<h4>":
        title = re.sub(r"</?b>", "", lines[i + 1]).strip()
        out.extend(["", f"### {title}", ""])
        i += 3
        continue
    m = re.match(r"^####\s+(.*)$", s)
    if m:
        out.append("### " + re.sub(r"</?b>", "", m.group(1)).strip())
        i += 1
        continue

    if s.startswith("<table"):
        rows, row, cell = [], None, None
        i += 1
        while lines[i].strip() != "</table>":
            t = lines[i].strip()
            if t == "<tr>":
                row = []
            elif t == "</tr>":
                rows.append(row)
            elif t == "<td></td>":
                row.append("")
            elif t == "<td>":
                cell = []
            elif t == "</td>":
                row.append(" ".join(cell))
                cell = None
            elif cell is not None and t:
                cell.append(t)
            i += 1
        out.append("")
        out.append("| " + " | ".join(rows[0]) + " |")
        out.append("|" + "---|" * len(rows[0]))
        for r in rows[1:]:
            out.append("| " + " | ".join(r) + " |")
        out.append("")
        i += 1
        continue

    m = re.match(r'^<toggle heading="h1">$', s)
    if m:
        title = lines[i + 1].strip()
        j = i + 2
        refs = []
        while lines[j].strip() != "</toggle>":
            if lines[j].strip():
                refs.append(lines[j].strip())
            j += 1
        refs = [r.replace("[claude.dev](http://claude.dev)", "claude.dev") for r in refs]
        out.extend([f"## {title}", "", '<details className="ref-toggle">',
                    f"<summary>Show all {len(refs)} references</summary>", "", '<div className="ref-list">', ""])
        out.extend(refs)
        out.extend(["", "</div>", "", "</details>", ""])
        i = j + 1
        continue

    out.append(line)
    i += 1

text = "\n".join(out)

# ---- inline emphasis: move edge whitespace outside the markers -----------------------------
text = re.sub(r"<b>(\s*)(.*?)(\s*)</b>", lambda m: f"{m.group(1)}**{m.group(2)}**{m.group(3)}", text)
text = re.sub(r"<i>(\s*)(.*?)(\s*)</i>", lambda m: f"{m.group(1)}*{m.group(2)}*{m.group(3)}", text)
text = re.sub(r"<code>(.*?)</code>", r"`\1`", text)

# ---- Unicode superscript and subscript digits become real <sup>/<sub> -----------------------
# The text font has only some of these characters (¹²³ but not ⁰ or ⁴ to ⁹), so a run such as
# "¹⁰⁰" would otherwise be drawn in two different fonts.
SUPERSCRIPTS = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹", "0123456789")
SUBSCRIPTS = str.maketrans("₀₁₂₃₄₅₆₇₈₉", "0123456789")
text = re.sub(r"[⁰¹²³⁴⁵⁶⁷⁸⁹]+", lambda m: f"<sup>{m.group(0).translate(SUPERSCRIPTS)}</sup>", text)
text = re.sub(r"[₀₁₂₃₄₅₆₇₈₉]+", lambda m: f"<sub>{m.group(0).translate(SUBSCRIPTS)}</sub>", text)

# ---- citation block points at the blog, not the private Notion page ------------------------
text = text.replace("```txt", "```bibtex")
text = re.sub(r"url\s+= \{https://app\.notion\.com/p/[0-9a-f]+\}",
              f"url          = {{https://zhentingqi.github.io{BASE}/}}", text)

# ---- tidy whitespace -----------------------------------------------------------------------
text = "\n".join(l.rstrip() for l in text.split("\n"))
text = re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"

# ---- pointers to other posts on the site, which are not in Notion ----------------------------
# Each card is set just before the given text, which must start a line.
POST_REFS = [
    ("Smith gives three reasons", "EoM"),
    ("### Bucket brigade", "ScaleMAS"),  # under Figure 7, at the end of the Blackboard section
]
refs_missing = []
for opening, other in POST_REFS:
    if re.search(rf"^{re.escape(opening)}", text, re.M):
        text = re.sub(rf"^{re.escape(opening)}", lambda m: f'<PostRef slug="{other}" />\n\n{m.group(0)}', text, count=1, flags=re.M)
    else:
        refs_missing.append((opening, other))

front = "\n".join([
    "---",
    "title: Steps Towards Artificial Collective Intelligence",
    "description: Some multi-agent systems keep improving as agents are added and many do not. What sets the ceiling, what a team costs, how natural and human collectives scale, and how to test a claim that a system scales.",
    "date: 2026-11-23",
    "type: essay",
    "tags: [multi-agent, collective intelligence, scaling]",
    f"authors: [{', '.join(authors)}]",
    "---",
    "",
    "",
])
open(dest, "w", encoding="utf-8").write(front + text)

# ---- report --------------------------------------------------------------------------------
print("authors:", authors)
if refs_missing:
    print("POST REFS NOT PLACED (their paragraph was not found):", refs_missing)
people_file = pathlib.Path(__file__).resolve().parent.parent / "content" / "people.toml"
known = {p["name"] for p in tomllib.loads(people_file.read_text(encoding="utf-8")).get("people", [])}
missing = [a for a in authors if a not in known]
if missing:
    print("NOT IN content/people.toml (no affiliation or photo will show):", missing)
print("chars:", len(text), "figures:", text.count("<Figure "), "videos:", text.count("<Video "),
      "callouts:", text.count("<Callout "), "h2:", len(re.findall(r"^## ", text, re.M)), "h3:", len(re.findall(r"^### ", text, re.M)))
left = sorted(set(re.findall(r"</?[a-z][a-z0-9-]*", text)))
print("lowercase tags left:", left)
no_code = re.sub(r"```.*?```", "", text, flags=re.S)
no_math = re.sub(r"\$\$.*?\$\$", "", no_code, flags=re.S)
no_math = re.sub(r"(?<!\\)\$[^$\n]*?(?<!\\)\$", "", no_math)
braces = [l for l in no_math.split("\n") if ("{" in l or "}" in l) and not l.startswith(("<Figure", "<Video"))]
print("lines with braces outside math/code:", braces[:5])
print("stray < in prose:", [l[:80] for l in no_math.split("\n") if re.search(r"<(?![A-Za-z/])", l)][:5])
print("unescaped $ left:", [l[:100] for l in no_math.split("\n") if re.search(r"(?<!\\)\$", l)][:5])
