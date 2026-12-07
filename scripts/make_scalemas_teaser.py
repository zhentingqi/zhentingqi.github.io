#!/usr/bin/env python3
"""
Draws the opening video of the ScaleMAS post: how the substrate works, one mechanism at a time.

    python3 scripts/make_scalemas_teaser.py            # writes public/blogs/ScaleMAS/teaser.mp4 and its poster
    python3 scripts/make_scalemas_teaser.py --still 16  # writes one frame (at 16 s) to check the drawing

The datastore is on top, drawn as what it is, a graph: messages are nodes and references are
arrows from a message to the earlier ones it cites. The agents stand below it and never address
one another. The film follows the paper's definitions:

  - publish appends a message; a message may reference earlier ones, and each reference moves
    the cited message's weight a fraction ALPHA of the way toward one;
  - search returns at most K of the messages that match, ranked by relevance plus weight;
  - visit follows a reference to the message it points to;
  - messages stay after their author leaves, and a newcomer catches up by searching.

It is an illustration, not the log of a run. K is 3 here so the picture stays readable (the
experiments use 8), and the weights' slow decay is left out. ALPHA is the paper's 0.3.

Needs matplotlib, numpy and ffmpeg. The type is STIX Two Text, which ships with macOS.
"""
import argparse
import math
import subprocess
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib import font_manager as fm
from matplotlib.patches import Circle, FancyBboxPatch, Polygon, Rectangle

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "blogs" / "ScaleMAS"

W, H, FPS = 1920, 980, 30
PX = 0.72  # one pixel, in the points matplotlib measures type and line widths in

FONT_DIR = Path("/System/Library/Fonts/Supplemental")
ROMAN = fm.FontProperties(fname=str(FONT_DIR / "STIXTwoText.ttf"))
ITALIC = fm.FontProperties(fname=str(FONT_DIR / "STIXTwoText-Italic.ttf"))
plt.rcParams["mathtext.fontset"] = "stix"

INK = "#1d1a18"
MUTED = "#7a726b"
RULE = "#d9d2c9"
TRACK = "#ece7e0"
PALE = "#f6f2ec"
CRIMSON = "#a51c30"
TINT = "#f3d9dd"

K = 3
ALPHA = 0.3

# ------------------------------------------------------------------------------------------
# The script of the film.
# ------------------------------------------------------------------------------------------

AGENTS = [1, 2, 3, 4, 5, 6]  # from left to right
LEAVES_AT = 26.0  # agent 3 leaves
JOINS_AT = 28.6  # agent 7 takes the place
WEIGHT_AT = 3.6  # the first reference: from here on the weights are shown

# publish: (when, how long the message takes to arrive, who, which message, what it references)
PUBLISHED = [
    (0.9, 1.2, 1, 0, []),
    (3.6, 1.2, 2, 1, [0]),
    (7.2, 0.8, 4, 2, [0]),
    (8.3, 0.8, 3, 3, [1, 0]),
    (9.4, 0.8, 5, 4, [3]),
    (10.5, 0.8, 6, 5, [2]),
    (11.6, 0.8, 1, 6, [3, 5]),
    (23.0, 1.0, 2, 7, [3, 1]),
    (34.2, 1.0, 7, 8, [3, 6]),
]
# search: (when, who, the messages that match, the K that come back in rank order)
SEARCHES = [
    (13.8, 2, [0, 2, 3, 4, 6], [3, 0, 2]),
    (29.6, 7, [1, 3, 6, 7], [3, 7, 6]),
]
# visit: (when, who, the message visited, the message whose reference pointed there)
VISITS = [(19.8, 2, 1, 3)]
LENGTH = 38.6

CAPTIONS = [
    (-0.5, "Agents never address one another: each publishes its work to a shared datastore."),
    (3.6, "A message references what it built on, and each reference adds weight to the message cited."),
    (7.2, "As the agents work, the datastore grows into a graph of linked messages."),
    (13.8, "search: an agent says what it needs, and matching messages are ranked by relevance plus weight."),
    (16.6, "At most k messages come back, however large the datastore has grown."),
    (19.8, "visit: follow a reference to read exactly the message it points to."),
    (23.0, "What the agent builds on them goes back into the datastore, with its references."),
    (26.0, "Messages outlive their authors: when an agent leaves, its work stays."),
    (28.6, "A newcomer catches up by searching, and builds on what it finds."),
]

# ------------------------------------------------------------------------------------------
# Where things are.
# ------------------------------------------------------------------------------------------

LABEL_X = 70
TRAY = (300, 40, 1740, 594)  # the datastore: left, top, right, bottom
CARD_W, CARD_H = 100, 64
# Where each message sits in the datastore. Later messages tend to the right, but it is a graph, not a row.
NODES = {
    0: (420, 300),
    1: (800, 150),
    2: (770, 460),
    3: (1130, 320),
    4: (1480, 230),
    5: (1110, 510),
    6: (1470, 480),
    7: (1160, 110),
    8: (1660, 365),
}

AGENT_Y, AGENT_R, AGENT_GAP = 738, 30, 230
PILE_Y = AGENT_Y + 50  # the top of what an agent has just read
TILE_W, TILE_H, TILE_GAP = 40, 10, 5
CAPTION_Y = 908


def slot(message):
    return NODES[message]


def ease(x):
    x = min(1.0, max(0.0, x))
    return 1 - (1 - x) ** 3


def ramp(t, start, length):
    """0 before `start`, 1 after `start + length`, eased in between."""
    return ease((t - start) / length)


def row_at(t):
    """Who is on screen at t, where each stands, and how far each has faded in."""
    left = (TRAY[0] + TRAY[2]) / 2 - AGENT_GAP * (len(AGENTS) - 1) / 2
    place, shown = {}, {}
    for i, agent in enumerate(AGENTS):
        place[agent] = left + AGENT_GAP * i
        shown[agent] = 1.0
    if t >= JOINS_AT:  # the newcomer stands where agent 3 stood
        place[7], shown[7] = place.pop(3), ramp(t, JOINS_AT, 0.6)
        del shown[3]
    elif t >= LEAVES_AT:
        shown[3] = 1 - ramp(t, LEAVES_AT + 1.0, 0.7)
    return place, shown


def weights_at(t):
    """The citation weight of each message at t."""
    weight = {}
    for when, flight, _, message, references in PUBLISHED:
        for cited in references:
            landed = when + flight + 0.25
            old = weight.get(cited, [(0, 0.0)])[-1][1]
            weight.setdefault(cited, [(0, 0.0)]).append((landed, old + ALPHA * (1 - old)))
    result = {}
    for message, steps in weight.items():
        value = 0.0
        for (t0, v0), (t1, v1) in zip(steps, steps[1:]):
            value = v1 if t >= t1 + 0.6 else (v0 + (v1 - v0) * ramp(t, t1, 0.6) if t >= t1 else value)
        result[message] = value
    return result


# ------------------------------------------------------------------------------------------
# Drawing.
# ------------------------------------------------------------------------------------------

fig = plt.figure(figsize=(W / 100, H / 100), dpi=100)
ax = fig.add_axes([0, 0, 1, 1])


def text(x, y, string, size, color=INK, alpha=1.0, italic=False, ha="center", va="center"):
    if alpha <= 0.01:
        return
    ax.text(x, y, string, fontproperties=ITALIC if italic else ROMAN, fontsize=size * PX, color=color, alpha=alpha, ha=ha, va=va)


def line(points, color=INK, width=2.2, alpha=1.0, dash=None):
    if alpha <= 0.01 or len(points) < 2:
        return
    xs, ys = zip(*points)
    ax.plot(xs, ys, color=color, linewidth=width * PX, alpha=alpha, solid_capstyle="round", linestyle=(0, dash) if dash else "-")


def head(tip, toward, color, alpha=1.0, size=14):
    """An arrowhead at `tip`, pointing the way the line was travelling from `toward`."""
    if alpha <= 0.01:
        return
    angle = math.atan2(tip[1] - toward[1], tip[0] - toward[0])
    back = (tip[0] - size * math.cos(angle), tip[1] - size * math.sin(angle))
    side = (size * 0.42 * math.sin(angle), -size * 0.42 * math.cos(angle))
    ax.add_patch(Polygon([tip, (back[0] + side[0], back[1] + side[1]), (back[0] - side[0], back[1] - side[1])], closed=True, facecolor=color, edgecolor="none", alpha=alpha))


def between(start, end, u):
    return start[0] + (end[0] - start[0]) * u, start[1] + (end[1] - start[1]) * u


def rim(a, b, gap=8):
    """Where the way from message a to message b leaves a's card."""
    (ax_, ay), (bx, by) = NODES[a], NODES[b]
    dx, dy = bx - ax_, by - ay
    reach = min((CARD_W / 2 + gap) / abs(dx) if dx else math.inf, (CARD_H / 2 + gap) / abs(dy) if dy else math.inf)
    return ax_ + dx * reach, ay + dy * reach


def reference(citing, cited, upto=1.0, steps=30):
    """The points of the arrow from a message to one it cites: nearly straight, with a slight bow."""
    start, end = rim(citing, cited), rim(cited, citing, gap=11)
    dx, dy = end[0] - start[0], end[1] - start[1]
    middle = ((start[0] + end[0]) / 2 - dy * 0.06, (start[1] + end[1]) / 2 + dx * 0.06)
    count = max(2, int(steps * upto))
    return [
        ((1 - u) ** 2 * start[0] + 2 * u * (1 - u) * middle[0] + u * u * end[0], (1 - u) ** 2 * start[1] + 2 * u * (1 - u) * middle[1] + u * u * end[1])
        for u in (upto * i / count for i in range(count + 1))
    ]


def agent(x, y, number, r, alpha=1.0, active=0.0, gone=0.0):
    if alpha <= 0.01:
        return
    edge = CRIMSON if active > 0.5 else INK
    if active > 0.01:
        ax.add_patch(Circle((x, y), r + 9, fill=False, edgecolor=CRIMSON, linewidth=2.6 * PX, alpha=alpha * active))
    ax.add_patch(Circle((x, y), r, facecolor=PALE, edgecolor=edge, linewidth=2.8 * PX, alpha=alpha))
    text(x, y + 1, str(number), r * 0.95, alpha=alpha, italic=True)
    if gone > 0.01:
        line([(x - r * 0.7, y - r * 0.7), (x + r * 0.7, y + r * 0.7)], color=CRIMSON, width=3.2, alpha=gone)
        line([(x - r * 0.7, y + r * 0.7), (x + r * 0.7, y - r * 0.7)], color=CRIMSON, width=3.2, alpha=gone)


def card(x, y, message, alpha=1.0, scale=1.0, mark=None, weight=None, bar=1.0):
    """A message, with its weight as a bar along its foot. `mark` is "match" (it matches a search) or "top" (it comes back)."""
    if alpha <= 0.01:
        return
    w, h = CARD_W * scale, CARD_H * scale
    edge, width = (CRIMSON, 3.6) if mark == "top" else (INK, 2.6)
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h, boxstyle=f"round,pad=0,rounding_size={8 * scale}", facecolor=TINT if mark else "white", edgecolor=edge, linewidth=width * PX, alpha=alpha))
    lift = 8 * scale * bar if weight is not None else 0
    ax.text(x, y + 1 - lift, f"$m_{{{message}}}$", fontsize=30 * scale * PX, color=INK, alpha=alpha, ha="center", va="center")
    if weight is not None and bar > 0.01:
        bw, bh = 72 * scale, 7 * scale
        ax.add_patch(Rectangle((x - bw / 2, y + 16 * scale), bw, bh, facecolor="#e4ddd4" if not mark else "white", edgecolor="none", alpha=alpha * bar))
        ax.add_patch(Rectangle((x - bw / 2, y + 16 * scale), bw * weight, bh, facecolor=CRIMSON, edgecolor="none", alpha=alpha * bar))


def pile(x, top_y, count, alpha=1.0, grown=1.0):
    """What an agent has just read: one small tile per message."""
    for i in range(count):
        appear = min(1.0, max(0.0, grown * count - i))
        if appear <= 0.01:
            continue
        top = top_y + i * (TILE_H + TILE_GAP)
        ax.add_patch(Rectangle((x - TILE_W / 2, top), TILE_W, TILE_H, facecolor=CRIMSON, edgecolor="none", alpha=alpha * appear))


def marks_at(t):
    """Which messages a search or a visit has lit at t, and the rank badges to draw."""
    marks, badges = {}, []
    for when, who, matches, top in SEARCHES:
        if when + 0.8 <= t < when + 4.6:
            leaving = 1 - ramp(t, when + 4.0, 0.6)
            if leaving > 0.3:
                for message in matches:
                    marks[message] = "top" if message in top and t >= when + 1.7 else "match"
            if t >= when + 1.7:
                for rank, message in enumerate(top):
                    badges.append((message, rank + 1, ramp(t, when + 1.7 + 0.15 * rank, 0.3) * leaving))
    for when, who, message, via in VISITS:
        if when + 0.7 <= t < when + 2.3:
            marks[message] = "top"
    return marks, badges


def draw_store(t):
    """The datastore: a graph whose nodes are messages and whose arrows are references."""
    shown = 1.0
    left, top, right, bottom = TRAY
    ax.add_patch(FancyBboxPatch((left, top), right - left, bottom - top, boxstyle="round,pad=0,rounding_size=16", facecolor="#fdfcfa", edgecolor=RULE, linewidth=2.4 * PX, alpha=shown))
    text(LABEL_X, (top + bottom) / 2, "datastore", 34, color=MUTED, italic=True, ha="left", alpha=shown)
    legend = shown * ramp(t, WEIGHT_AT + 1.2, 0.6)
    if legend > 0.01:
        ax.add_patch(Rectangle((left + 30, bottom - 36), 56, 7, facecolor="#e4ddd4", edgecolor="none", alpha=legend))
        ax.add_patch(Rectangle((left + 30, bottom - 36), 34, 7, facecolor=CRIMSON, edgecolor="none", alpha=legend))
        text(left + 98, bottom - 32, "weight", 27, color=MUTED, italic=True, ha="left", alpha=legend)
        line([(left + 200, bottom - 32), (left + 250, bottom - 32)], color=MUTED, width=1.9, alpha=legend)
        head((left + 256, bottom - 32), (left + 200, bottom - 32), MUTED, alpha=legend, size=12)
        text(left + 268, bottom - 32, "references", 27, color=MUTED, italic=True, ha="left", alpha=legend)

    weight = weights_at(t)
    marks, badges = marks_at(t)

    # References: an arrow from a message to each earlier message it cites.
    for when, flight, _, message, references in PUBLISHED:
        for cited in references:
            drawn = ramp(t, when + flight, 0.6)
            if drawn <= 0.01:
                continue
            lit = any(v_when + 0.1 <= t < v_when + 2.4 and cited == visited and message == via for v_when, _, visited, via in VISITS)
            fresh = 1 - ramp(t, when + flight + 0.9, 0.8)  # a reference is crimson while it is new
            color = CRIMSON if lit or fresh > 0.5 else MUTED
            arc = reference(message, cited, drawn)
            line(arc, color=color, width=3.0 if lit else 2.0, alpha=shown)
            if drawn > 0.9:
                head(arc[-1], arc[-4], color, alpha=shown, size=15 if lit else 13)

    bars = ramp(t, WEIGHT_AT + 0.9, 0.6)
    for when, flight, who, message, references in PUBLISHED:
        landed = ramp(t, when + flight - 0.05, 0.15)
        if landed <= 0.01:
            continue
        x, y = slot(message)
        if message == 3 and LEAVES_AT + 0.5 <= t < JOINS_AT + 0.4:  # the work of the agent that left is still here
            ring = ramp(t, LEAVES_AT + 0.5, 0.4) * (1 - ramp(t, JOINS_AT - 0.2, 0.6))
            ax.add_patch(FancyBboxPatch((x - CARD_W / 2 - 10, y - CARD_H / 2 - 10), CARD_W + 20, CARD_H + 20, boxstyle="round,pad=0,rounding_size=13", facecolor="none", edgecolor=CRIMSON, linewidth=2.4 * PX, linestyle=(0, (4, 3)), alpha=ring))
        card(x, y, message, alpha=landed * shown, mark=marks.get(message), weight=weight.get(message, 0.0), bar=bars)

    for message, rank, visible in badges:
        if visible > 0.01:
            x, y = slot(message)
            ax.add_patch(Circle((x + CARD_W / 2 - 2, y - CARD_H / 2 + 2), 16, facecolor=CRIMSON, edgecolor="white", linewidth=2 * PX, alpha=visible))
            text(x + CARD_W / 2 - 2, y - CARD_H / 2 + 3, str(rank), 23, color="white", alpha=visible)


def draw_operations(t, place):
    """Whatever is in the air between an agent and the datastore, and the name of the operation."""
    r = AGENT_R
    piles, active = {}, {}
    weight = weights_at(t)

    def name(who, word, start, end):
        if who in place and start <= t < end:
            visible = ramp(t, start, 0.25) * (1 - ramp(t, end - 0.3, 0.3))
            active[who] = max(active.get(who, 0), visible)
            text(place[who] - r - 20, AGENT_Y, word, 32, color=CRIMSON, italic=True, alpha=visible, ha="right")

    for when, flight, who, message, references in PUBLISHED:
        if who not in place:
            continue
        name(who, "publish", when - 0.25, when + flight + 0.5)
        if when <= t < when + flight:
            u = ease((t - when) / flight)
            x, y = between((place[who], AGENT_Y - r - 34), slot(message), u)
            card(x, y, message, alpha=min(1, u * 5), scale=0.55 + 0.45 * u)

    for when, who, matches, top in SEARCHES:
        if who not in place:
            continue
        name(who, "search", when - 0.25, when + 3.9)
        if when <= t < when + 0.8:  # the query goes up
            u = ease((t - when) / 0.8)
            x, y = between((place[who], AGENT_Y - r - 30), (place[who], TRAY[3] - 4), u)
            fade = 1 - max(0, u - 0.8) / 0.2
            ax.add_patch(FancyBboxPatch((x - 46, y - 17), 92, 34, boxstyle="round,pad=0,rounding_size=17", facecolor="white", edgecolor=CRIMSON, linewidth=2.4 * PX, alpha=fade))
            text(x, y, "query", 25, color=CRIMSON, italic=True, alpha=fade)
        for rank, message in enumerate(top):  # the K best come back
            begin = when + 2.6 + 0.18 * rank
            if begin <= t < begin + 0.9:
                u = ease((t - begin) / 0.9)
                x, y = between(slot(message), (place[who], PILE_Y + 10), u)
                card(x, y, message, scale=1 - 0.6 * u, mark="top", weight=weight.get(message, 0.0), alpha=1 - 0.7 * max(0, u - 0.7) / 0.3)
        if t >= when + 3.3:
            piles[who] = (K, K, ramp(t, when + 3.3, 0.5))

    for when, who, message, via in VISITS:
        if who not in place:
            continue
        name(who, "visit", when - 0.25, when + 2.3)
        if when + 0.9 <= t < when + 1.9:
            u = ease((t - when - 0.9) / 1.0)
            x, y = between(slot(message), (place[who], PILE_Y + 10), u)
            card(x, y, message, scale=1 - 0.6 * u, mark="top", weight=weight.get(message, 0.0), alpha=1 - 0.7 * max(0, u - 0.7) / 0.3)
        if t >= when + 1.7:  # one more message read, on top of the K from the search
            piles[who] = (K, K + 1, ramp(t, when + 1.7, 0.4))
    return piles, active


def caption_at(t):
    """The sentence under the picture at time t, and how visible it is while it changes."""
    for (start, sentence), following in zip(CAPTIONS, CAPTIONS[1:] + [(LENGTH + 1, "")]):
        if start <= t < following[0]:
            return sentence, min(ramp(t, start, 0.3), 1 - ramp(t, following[0] - 0.25, 0.25) if following[1] else 1.0)
    return "", 0.0


def draw(t):
    ax.cla()
    ax.set_xlim(0, W)
    ax.set_ylim(H, 0)
    ax.axis("off")

    place, shown = row_at(t)
    r = AGENT_R
    text(LABEL_X, AGENT_Y, "agents", 34, color=MUTED, italic=True, ha="left")
    text(LABEL_X, PILE_Y + 22, "reads", 34, color=MUTED, italic=True, ha="left", alpha=ramp(t, SEARCHES[0][0] + 3.0, 0.6))

    draw_store(t)
    for who, x in place.items():
        leaving = ramp(t, LEAVES_AT, 0.4) * (1 - ramp(t, LEAVES_AT + 1.2, 0.5)) if who == 3 and t >= LEAVES_AT else 0.0
        agent(x, AGENT_Y, who, r, alpha=shown[who], gone=leaving)
        if who == 3 and LEAVES_AT <= t < LEAVES_AT + 1.7:
            text(x - r - 20, AGENT_Y, "leaves", 32, color=CRIMSON, italic=True, alpha=leaving, ha="right")
        if who == 7 and JOINS_AT <= t < JOINS_AT + 1.0:
            text(x - r - 20, AGENT_Y, "joins", 32, color=CRIMSON, italic=True, alpha=ramp(t, JOINS_AT, 0.3) * (1 - ramp(t, JOINS_AT + 0.6, 0.3)), ha="right")

    piles, active = draw_operations(t, place)
    for who, x in place.items():
        if active.get(who, 0) > 0.01:
            agent(x, AGENT_Y, who, r, alpha=shown[who], active=active[who])
        if who in piles:
            before, count, grown = piles[who]
            pile(x, PILE_Y, before, alpha=shown[who])
            pile(x, PILE_Y, count, alpha=shown[who], grown=grown)

    sentence, alpha = caption_at(t)
    text(W / 2, CAPTION_Y, sentence, 39, alpha=alpha)
    fig.canvas.draw()
    return np.asarray(fig.canvas.buffer_rgba())[:, :, :3]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--still", type=float, help="write one frame, at this many seconds, instead of the video")
    parser.add_argument("--out", type=Path, help="where to write (default: public/blogs/ScaleMAS/teaser.mp4, or a PNG beside it for --still)")
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    if args.still is not None:
        target = args.out or OUT / "teaser.still.png"
        plt.imsave(target, draw(args.still))
        print("wrote", target)
        return

    target = args.out or OUT / "teaser.mp4"
    frames = int(LENGTH * FPS)
    encoder = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-movflags", "+faststart", str(target)],
        stdin=subprocess.PIPE,
    )
    for frame in range(frames):
        encoder.stdin.write(draw(frame / FPS).tobytes())
        if frame % 150 == 0:
            print(f"{frame}/{frames} frames", flush=True)
    encoder.stdin.close()
    encoder.wait()

    # The poster is what the page shows before the video loads: a search, with its three results marked.
    poster = target.with_suffix(".poster.jpg")
    plt.imsave(poster.with_suffix(".png"), draw(SEARCHES[0][0] + 2.4))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(poster.with_suffix(".png")), "-q:v", "3", str(poster)], check=True)
    poster.with_suffix(".png").unlink()
    print(f"wrote {target} ({LENGTH:.1f} s) and {poster}")


if __name__ == "__main__":
    main()
