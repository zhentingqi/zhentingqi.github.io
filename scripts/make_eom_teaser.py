#!/usr/bin/env python3
"""
Draws the opening video of the Economy of Minds post: three tasks in the life of a small agent
society, told through the agents' wealth.

    python3 scripts/make_eom_teaser.py            # writes public/blogs/EoM/teaser.mp4 and its poster
    python3 scripts/make_eom_teaser.py --still 21  # writes one frame (at 21 s) to check the drawing

What it shows is the mechanism of the paper, step by step:

  - agents that can take the next step bid for it, and the highest bid wins;
  - the winner acts and pays its bid to the agent that acted before it (the first pays the bank);
  - a solved task pays a reward to the last agent; a dead end pays nothing;
  - after every task each agent pays rent;
  - an agent whose wealth falls below zero is removed and replaced by a variant, and the
    richest agent is copied and mutated; a new agent bids just above the others, so it is
    tried at least once.

The story is an illustration, not the log of a run: the bids, the reward and the rent below are
round numbers chosen so that all of this happens within three tasks. The wealth shown is worked
out from them with the paper's own update rule, so every bar on screen adds up.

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
from matplotlib.patches import Circle, Polygon, Rectangle

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "blogs" / "EoM"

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
CRIMSON = "#a51c30"

# ------------------------------------------------------------------------------------------
# The economy.
# ------------------------------------------------------------------------------------------

START, REWARD, RENT = 0.5, 1.0, 0.1
FULL = 1.2  # the wealth that fills a bar

# name: (what its tool does, fill, edge, the column it stands in, its place in the column, its bid)
AGENTS = {
    "Edgar": ("SEC filings", "#bfeadb", "#2c9f79", 0, 0, 0.25),
    "Tavily": ("web search", "#f9cfbb", "#dd6238", 1, 0, 0.30),
    "ParseHTML": ("read pages", "#c6d6f3", "#4873c4", 2, 0, 0.35),
    "RetrieveInfo": ("recall docs", "#f6cbdc", "#d2548c", 3, 0, 0.40),
    "Answer": ("submit only", "#d0e8b0", "#5c9a2e", 4, 0, 0.45),
    # The two agents born during the story. A newcomer bids just above the highest bid around.
    "ParseHTML′": ("read pages", "#c6d6f3", "#4873c4", 2, 0, 0.47),
    "Answer′": ("submit only", "#d0e8b0", "#5c9a2e", 4, 1, 0.50),
}
FOUNDERS = ["Edgar", "Tavily", "ParseHTML", "RetrieveInfo", "Answer"]

# Each task: its steps, as (the agents that bid, the one that wins), and whether it is solved.
TASKS = [
    dict(steps=[(["Edgar", "Tavily"], "Tavily"), (["ParseHTML", "RetrieveInfo"], "RetrieveInfo"), (["ParseHTML", "Answer"], "Answer")], solved=True),
    dict(steps=[(["Edgar", "Tavily"], "Tavily"), (["Edgar", "ParseHTML"], "ParseHTML")], solved=False),
    dict(steps=[(["Edgar", "Tavily"], "Tavily"), (["RetrieveInfo", "ParseHTML′"], "ParseHTML′"), (["Answer", "Answer′"], "Answer′")], solved=True),
]

CAPTION = {
    "intro": "Five agents, each with one tool and some wealth.",
    "bid": "Agents that can take the next step bid for it. The highest bid wins.",
    "pay": "The winner acts, and pays its bid to the agent that acted before it.",
    "solved": "Solved: the reward goes to the last agent, and everyone before it has been paid.",
    "failed": "A dead end: no reward comes in, so the last agent has paid for nothing.",
    "rent": "After every task, each agent pays rent.",
    "adapt": "An agent with no wealth left is replaced by a variant. The richest is copied and mutated.",
    "newcomer": "A new agent bids just above the others, so it is tried at least once.",
    "outro": "No one is in charge: prices decide who acts and who survives.",
}

# ------------------------------------------------------------------------------------------
# The script of the film: when each thing happens, and what every agent owns at every moment.
# ------------------------------------------------------------------------------------------


def write_script():
    """Lays the story out in time. Returns the shots, each agent's wealth over time, births and deaths."""
    wealth = {name: [(0.0, START)] for name in FOUNDERS}  # name -> [(time, wealth from then on)]
    alive = {name: (0.0, None) for name in FOUNDERS}  # name -> (born, died)
    captions = [("intro", 0.4)]
    shots = []

    def owns(name):
        return wealth[name][-1][1]

    def change(name, amount, start, length=0.8):
        """The agent's wealth moves by `amount` over `length` seconds from `start`."""
        wealth[name].append((start, owns(name)))
        wealth[name].append((start + length, owns(name) + amount))

    t = 3.0
    for number, task in enumerate(TASKS):
        shot = dict(number=number, start=t, steps=[], solved=task["solved"])
        t += 0.6
        previous = None
        for bidders, winner in task["steps"]:
            newcomer = any(alive[name][0] > 0 for name in bidders)
            step = dict(bidders=bidders, winner=winner, bid=t, win=t + 1.15, act=t + 1.55, pay=t + 2.2, payee=previous)
            captions.append(("newcomer" if newcomer else "bid", t))
            captions.append(("pay", step["act"]))
            price = AGENTS[winner][5]
            change(winner, -price, step["pay"])
            if previous:
                change(previous, price, step["pay"])
            shot["steps"].append(step)
            previous = winner
            t += 3.3
        shot["outcome"] = t
        captions.append(("solved" if task["solved"] else "failed", t))
        if task["solved"]:
            change(previous, REWARD, t + 0.5, 0.9)
        t += 2.6
        shot["rent"] = t
        captions.append(("rent", t))
        for name, (born, died) in alive.items():
            if died is None:
                change(name, -RENT, t + 0.3, 0.7)
        t += 1.9
        shot["adapt"] = None
        broke = [name for name, (born, died) in alive.items() if died is None and owns(name) < 0]
        if broke:
            shot["adapt"] = t
            captions.append(("adapt", t))
            for name in broke:
                alive[name] = (alive[name][0], t + 0.4)
                heir = name + "′"
                alive[heir] = (t + 1.7, None)
                wealth[heir] = [(0.0, START)]
            richest = max((name for name, (born, died) in alive.items() if died is None and born < t), key=owns)
            alive[richest + "′"] = (t + 2.5, None)
            wealth[richest + "′"] = [(0.0, START)]
            shot["parent"] = richest
            t += 4.4
        shot["end"] = t
        t += 0.5
        shots.append(shot)
    captions.append(("outro", t))
    return shots, wealth, alive, captions, t + 3.4


SHOTS, WEALTH, ALIVE, CAPTIONS, LENGTH = write_script()

# ------------------------------------------------------------------------------------------
# Where things are.
# ------------------------------------------------------------------------------------------

LABEL_X = 70
COLUMN_X0, COLUMN_GAP = 450, 300
AGENT_Y, AGENT_R = 200, 35
BAR_Y, BAR_W, BAR_H = 264, 112, 16
PAIR_GAP = 140  # between two agents that share a column

CHAIN_Y = 590  # the row of states
ACTOR_Y = 478  # the agents acting on them
STEP = 290
STATE = 84

STREAM_Y = 762
CAPTION_Y = 892


def home(name):
    """Where an agent stands in the society: under its tool, a copy to the right of its parent."""
    column, place = AGENTS[name][3], AGENTS[name][4]
    return COLUMN_X0 + COLUMN_GAP * column + place * PAIR_GAP, AGENT_Y


def ease(x):
    x = min(1.0, max(0.0, x))
    return 1 - (1 - x) ** 3


def ramp(t, start, length):
    """0 before `start`, 1 after `start + length`, eased in between."""
    return ease((t - start) / length)


def wealth_at(name, t):
    points = WEALTH[name]
    value = points[0][1]
    for (t0, v0), (t1, v1) in zip(points, points[1:]):
        if t >= t1:
            value = v1
        elif t > t0:
            return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0))
    return value


# ------------------------------------------------------------------------------------------
# Drawing.
# ------------------------------------------------------------------------------------------

fig = plt.figure(figsize=(W / 100, H / 100), dpi=100)
ax = fig.add_axes([0, 0, 1, 1])


def text(x, y, string, size, color=INK, alpha=1.0, italic=False, ha="center", va="center"):
    if alpha <= 0.01:
        return
    ax.text(x, y, string, fontproperties=ITALIC if italic else ROMAN, fontsize=size * PX, color=color, alpha=alpha, ha=ha, va=va)


def disc(x, y, name, r=AGENT_R, alpha=1.0, ring=0.0, solid=0.0):
    """An agent. `ring` is the broken ring of a bidder, `solid` the full ring of a winner."""
    if alpha <= 0.01:
        return
    _, fill, edge = AGENTS[name][:3]
    if ring > 0.01:
        ax.add_patch(Circle((x, y), r + 10, fill=False, edgecolor=edge, linewidth=2 * PX, alpha=alpha * ring, linestyle=(0, (3, 2.2))))
    if solid > 0.01:
        ax.add_patch(Circle((x, y), r + 10, fill=False, edgecolor=edge, linewidth=3.2 * PX, alpha=alpha * solid))
    ax.add_patch(Circle((x, y), r, facecolor=fill, edgecolor=edge, linewidth=3 * PX, alpha=alpha))
    text(x - (3 if name.endswith("′") else 0), y + 1, name[0], r * 1.05, alpha=alpha, italic=True)
    if name.endswith("′"):
        text(x + r * 0.42, y - r * 0.3, "′", r * 0.95, alpha=alpha)


def line(points, color=INK, width=2.2, alpha=1.0, dashed=False):
    if alpha <= 0.01 or len(points) < 2:
        return
    xs, ys = zip(*points)
    ax.plot(xs, ys, color=color, linewidth=width * PX, alpha=alpha, solid_capstyle="round", linestyle=(0, (5, 5)) if dashed else "-")


def head(tip, toward, color, alpha=1.0, size=15):
    """An arrowhead at `tip`, pointing the way the line was travelling from `toward`."""
    if alpha <= 0.01:
        return
    angle = math.atan2(tip[1] - toward[1], tip[0] - toward[0])
    back = (tip[0] - size * math.cos(angle), tip[1] - size * math.sin(angle))
    side = (size * 0.42 * math.sin(angle), -size * 0.42 * math.cos(angle))
    ax.add_patch(Polygon([tip, (back[0] + side[0], back[1] + side[1]), (back[0] - side[0], back[1] - side[1])], closed=True, facecolor=color, edgecolor="none", alpha=alpha))


def curve(start, end, lift, upto=1.0, steps=44):
    """The points of an arc from start to end that rises `lift` above them, as far as `upto`."""
    middle = ((start[0] + end[0]) / 2, min(start[1], end[1]) - lift)
    count = max(2, int(steps * upto))
    return [
        ((1 - u) ** 2 * start[0] + 2 * u * (1 - u) * middle[0] + u * u * end[0], (1 - u) ** 2 * start[1] + 2 * u * (1 - u) * middle[1] + u * u * end[1])
        for u in (upto * i / count for i in range(count + 1))
    ]


def payment(start, end, lift, t, begin, label, alpha=1.0, width=2.4):
    """An arrow of money from start to end: it draws itself, and a coin runs along it."""
    drawn = ramp(t, begin, 0.55)
    if drawn <= 0.01 or alpha <= 0.01:
        return
    points = curve(start, end, lift, drawn)
    line(points, color=CRIMSON, width=width, alpha=alpha)
    head(points[-1], points[-3] if len(points) > 2 else points[0], CRIMSON, alpha)
    top = curve(start, end, lift, 0.5)[-1]
    text(top[0], top[1] - 24, label, 28, color=CRIMSON, italic=True, alpha=alpha * drawn)
    travelled = (t - begin - 0.1) / 0.75
    if 0 < travelled < 1:
        coin = curve(start, end, lift, ease(travelled))[-1]
        ax.add_patch(Circle(coin, 9, facecolor=CRIMSON, edgecolor="white", linewidth=1.5 * PX, alpha=alpha))


def cross(x, y, size, alpha=1.0, width=3.4):
    line([(x - size, y - size), (x + size, y + size)], color=CRIMSON, width=width, alpha=alpha)
    line([(x - size, y + size), (x + size, y - size)], color=CRIMSON, width=width, alpha=alpha)


def state(x, label, alpha=1.0, reward=0.0, bank=False):
    if alpha <= 0.01:
        return
    ax.add_patch(Rectangle((x - STATE / 2, CHAIN_Y - STATE / 2), STATE, STATE, facecolor=TRACK if bank else "white", edgecolor=MUTED if bank else INK, linewidth=2.8 * PX, alpha=alpha, joinstyle="round"))
    if reward > 0.01:
        ax.add_patch(Rectangle((x - STATE / 2, CHAIN_Y - STATE / 2), STATE, STATE, facecolor=CRIMSON, edgecolor=CRIMSON, linewidth=2.8 * PX, alpha=alpha * reward, joinstyle="round"))
    if label:
        ax.text(x, CHAIN_Y + 1, label, fontsize=36 * PX, color="white" if reward > 0.5 else INK, alpha=alpha, ha="center", va="center")


def money(value):
    return f"−${-value:.2f}" if value < -0.004 else f"${max(value, 0):.2f}"


def draw_society(t):
    """The agents under their tools, each with its wealth as a bar and a number."""
    shown = ramp(t, 0.2, 0.6)
    text(LABEL_X, AGENT_Y, "agents", 34, color=MUTED, italic=True, ha="left", alpha=shown)
    text(LABEL_X, BAR_Y + 8, "wealth", 34, color=MUTED, italic=True, ha="left", alpha=ramp(t, 1.2, 0.6))
    for i, name in enumerate(FOUNDERS):
        x = COLUMN_X0 + COLUMN_GAP * i
        text(x, 52, name, 38, alpha=ramp(t, 0.3 + 0.14 * i, 0.6))
        text(x, 96, AGENTS[name][0], 28, color=MUTED, italic=True, alpha=ramp(t, 0.3 + 0.14 * i, 0.6))

    # Who is bidding, and who has won, right now.
    bidding, winning, offers = {}, {}, {}
    for shot in SHOTS:
        for step in shot["steps"]:
            leave = 1 - ramp(t, step["act"] + 0.2, 0.4)
            if step["bid"] <= t < step["act"] + 0.7:
                for name in step["bidders"]:
                    bidding[name] = ramp(t, step["bid"], 0.3) * leave
                    offers[name] = (AGENTS[name][5], ramp(t, step["bid"] + 0.2, 0.3) * leave, name == step["winner"] and t >= step["win"])
                winning[step["winner"]] = ramp(t, step["win"], 0.25) * leave

    for name, (born, died) in ALIVE.items():
        x, y = home(name)
        if born > 0:
            grown = ramp(t, born, 0.8)
            if grown <= 0:
                continue
            parent = name[:-1]
            px, py = home(parent)
            if (px, py) != (x, y):
                # Copied from a living agent: it grows out of its parent.
                line([(px, py), (px + (x - px) * grown, py + (y - py) * grown)], color=MUTED, width=1.6, alpha=0.7 * (1 - ramp(t, born + 1.3, 0.5)))
                x, y = px + (x - px) * grown, py + (y - py) * grown
            alpha, radius = grown, AGENT_R * (0.55 + 0.45 * grown)
            fresh = 1 - ramp(t, born + 2.2, 0.8)
        else:
            alpha, radius, fresh = ramp(t, 0.5 + 0.14 * FOUNDERS.index(name), 0.6), AGENT_R, 0.0
        gone = 0.0
        if died is not None and t >= died:
            gone = ramp(t, died + 0.9, 0.6)
        disc(x, y, name, r=radius * (1 - 0.3 * gone), alpha=alpha * (1 - gone), ring=max(bidding.get(name, 0) * (1 - winning.get(name, 0)), fresh), solid=winning.get(name, 0))
        if died is not None and t >= died:
            cross(x, y, 22, alpha=ramp(t, died, 0.3) * (1 - gone))
            text(x, y - AGENT_R - 26, "bankrupt", 26, color=CRIMSON, italic=True, alpha=ramp(t, died, 0.3) * (1 - gone))
        if name in offers:
            amount, visible, won = offers[name]
            # Two bidders under one tool stand close together, so their bids are printed without the word.
            crowded = any(other != name and AGENTS[other][3] == AGENTS[name][3] for other in offers)
            text(x, y - AGENT_R - 26, f"${amount:.2f}" if crowded else f"bids ${amount:.2f}", 27, color=CRIMSON if won else MUTED, italic=True, alpha=visible)

        # Its wealth: a bar that fills up to FULL, and the figure under it.
        visible = (ramp(t, 1.3, 0.6) if born == 0 else alpha) * (1 - gone)
        if visible > 0.01:
            owns = wealth_at(name, t)
            left = x - BAR_W / 2
            ax.add_patch(Rectangle((left, BAR_Y), BAR_W, BAR_H, facecolor=TRACK, edgecolor="none", alpha=visible))
            ax.add_patch(Rectangle((left, BAR_Y), BAR_W * min(1, max(0, owns) / FULL), BAR_H, facecolor=CRIMSON, edgecolor="none", alpha=visible))
            text(x, BAR_Y + BAR_H + 24, money(owns), 28, color=CRIMSON if owns < 0 else INK, alpha=visible)

    # Rent: a small note beside the wealth while it is being collected.
    for shot in SHOTS:
        if shot["rent"] <= t < shot["rent"] + 1.7:
            note = ramp(t, shot["rent"], 0.3) * (1 - ramp(t, shot["rent"] + 1.3, 0.4))
            text(LABEL_X, BAR_Y + 50, f"rent −${RENT:.2f} each", 27, color=CRIMSON, italic=True, ha="left", alpha=note)


def draw_chain(t, shot):
    """One task: the states it passes through, who acts, who pays whom, and how it ends."""
    steps = shot["steps"]
    n = len(steps)
    leaving = 1 - ramp(t, shot["end"] - 0.1, 0.5)
    quiet = 1 - 0.75 * ramp(t, shot["rent"], 0.5)  # the finished chain steps back while rent and births happen
    show = leaving * quiet
    x0 = W / 2 - n * STEP / 2 + 60
    bank = x0 - 250

    text(LABEL_X, CHAIN_Y, f"task {shot['number'] + 1}", 34, color=MUTED, italic=True, ha="left", alpha=ramp(t, shot["start"], 0.4) * leaving)
    appear = ramp(t, shot["start"] + 0.15, 0.4)
    state(bank, "", alpha=appear * show, bank=True)
    text(bank, CHAIN_Y + STATE / 2 + 30, "bank", 28, color=MUTED, italic=True, alpha=appear * show)
    state(x0, "$S_0$", alpha=appear * show)

    for i, step in enumerate(steps):
        if t < step["act"]:
            break
        left, right = x0 + i * STEP, x0 + (i + 1) * STEP
        actor = ((left + right) / 2, ACTOR_Y)
        solved_here = shot["solved"] and i == n - 1

        drawn = ramp(t, step["act"] + 0.2, 0.45)
        tip = left + STATE / 2 + 10 + (right - STATE / 2 - 12 - (left + STATE / 2 + 10)) * drawn
        line([(left + STATE / 2 + 10, CHAIN_Y), (tip, CHAIN_Y)], width=2.4, alpha=show * min(1, drawn * 4))
        head((tip, CHAIN_Y), (left, CHAIN_Y), INK, alpha=show * min(1, drawn * 4))
        reward = ramp(t, shot["outcome"] + 0.1, 0.5) if solved_here else 0.0
        state(right, f"$S_{{{i + 1}}}$", alpha=ramp(t, step["act"] + 0.5, 0.35) * show, reward=reward)

        # The winner comes down from its place in the society.
        hx, hy = home(step["winner"])
        arrived = ramp(t, step["act"], 0.5)
        disc(hx + (actor[0] - hx) * arrived, hy + (actor[1] - hy) * arrived, step["winner"], r=AGENT_R - 2, alpha=show * min(1, arrived * 3))

        # It pays its bid to the agent that acted before it; the first one pays the bank.
        price = f"${AGENTS[step['winner']][5]:.2f}"
        if i == 0:
            payment((actor[0] - 18, actor[1] - AGENT_R - 5), (bank + 6, CHAIN_Y - STATE / 2 - 8), 70, t, step["pay"], price, alpha=show)
        else:
            previous = ((x0 + (i - 1) * STEP + left) / 2, ACTOR_Y)
            payment((actor[0] - 18, actor[1] - AGENT_R - 5), (previous[0] + 18, previous[1] - AGENT_R - 5), 66, t, step["pay"], price, alpha=show)

    if t >= shot["outcome"]:
        end = x0 + n * STEP
        last = ((x0 + (n - 1) * STEP + end) / 2, ACTOR_Y)
        if shot["solved"]:
            payment((end, CHAIN_Y - STATE / 2 - 5), (last[0] + 24, last[1] - AGENT_R + 4), 104, t, shot["outcome"] + 0.4, "", alpha=show, width=3)
            text(end + 150, CHAIN_Y, f"reward ${REWARD:.2f}", 30, color=CRIMSON, italic=True, alpha=show * ramp(t, shot["outcome"] + 0.2, 0.4))
        else:
            failed = ramp(t, shot["outcome"] + 0.1, 0.5)
            line([(end + STATE / 2 + 14, CHAIN_Y), (end + STATE / 2 + 14 + 84 * failed, CHAIN_Y)], color=MUTED, width=2, alpha=show * failed, dashed=True)
            cross(end + STATE / 2 + 128, CHAIN_Y, 17, alpha=show * ramp(t, shot["outcome"] + 0.45, 0.35))
            text(end + STATE / 2 + 128, CHAIN_Y + STATE / 2 + 30, "no reward", 30, color=CRIMSON, italic=True, alpha=show * ramp(t, shot["outcome"] + 0.5, 0.4))


def draw_stream(t):
    """The tasks so far: solved ones filled, failed ones crossed, the current one ringed."""
    shown = ramp(t, 1.6, 0.6)
    gap = 150
    x0 = W / 2 - gap + 60
    text(LABEL_X, STREAM_Y, "stream of tasks", 34, color=MUTED, italic=True, ha="left", alpha=shown)
    line([(x0, STREAM_Y), (x0 + gap * (len(SHOTS) - 1), STREAM_Y)], color=RULE, width=2, alpha=shown)
    for shot in SHOTS:
        x = x0 + gap * shot["number"]
        decided = ramp(t, shot["outcome"] + 0.2, 0.4)
        ax.add_patch(Circle((x, STREAM_Y), 14, facecolor="white", edgecolor=RULE if t < shot["start"] else INK, linewidth=2.4 * PX, alpha=shown))
        if decided > 0.01:
            if shot["solved"]:
                ax.add_patch(Circle((x, STREAM_Y), 14, facecolor=CRIMSON, edgecolor=CRIMSON, linewidth=2.4 * PX, alpha=decided))
            else:
                cross(x, STREAM_Y, 7, alpha=decided, width=2.4)
        if shot["start"] <= t < shot["end"] + 0.5:
            current = ramp(t, shot["start"], 0.3) * (1 - ramp(t, shot["end"], 0.4))
            ax.add_patch(Circle((x, STREAM_Y), 25, fill=False, edgecolor=INK, linewidth=2 * PX, alpha=current))
    legend = x0 + gap * (len(SHOTS) - 1) + 170
    ax.add_patch(Circle((legend, STREAM_Y), 10, facecolor=CRIMSON, edgecolor=CRIMSON, alpha=shown))
    text(legend + 22, STREAM_Y, "solved", 28, color=MUTED, italic=True, ha="left", alpha=shown)
    ax.add_patch(Circle((legend + 150, STREAM_Y), 10, facecolor="white", edgecolor=INK, linewidth=2 * PX, alpha=shown))
    cross(legend + 150, STREAM_Y, 5, alpha=shown, width=2)
    text(legend + 172, STREAM_Y, "not solved", 28, color=MUTED, italic=True, ha="left", alpha=shown)


def caption_at(t):
    """The sentence under the picture at time t, and how visible it is while it changes."""
    for (key, start), following in zip(CAPTIONS, CAPTIONS[1:] + [(None, LENGTH + 1)]):
        if start <= t < following[1]:
            leaving = 1 - ramp(t, following[1] - 0.25, 0.25) if following[0] not in (None, key) else 1.0
            return CAPTION[key], min(ramp(t, start, 0.3), leaving)
    return "", 0.0


def draw(t):
    ax.cla()
    ax.set_xlim(0, W)
    ax.set_ylim(H, 0)
    ax.axis("off")
    draw_society(t)
    for shot in SHOTS:
        if shot["start"] <= t < shot["end"] + 0.5:
            draw_chain(t, shot)
    draw_stream(t)
    sentence, alpha = caption_at(t)
    text(W / 2, CAPTION_Y, sentence, 41, alpha=alpha)
    fig.canvas.draw()
    return np.asarray(fig.canvas.buffer_rgba())[:, :, :3]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--still", type=float, help="write one frame, at this many seconds, instead of the video")
    parser.add_argument("--out", type=Path, help="where to write (default: public/blogs/EoM/teaser.mp4, or a PNG beside it for --still)")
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

    # The poster is what the page shows before the video loads: the first task, just solved.
    poster = target.with_suffix(".poster.jpg")
    plt.imsave(poster.with_suffix(".png"), draw(SHOTS[0]["outcome"] + 2.0))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(poster.with_suffix(".png")), "-q:v", "3", str(poster)], check=True)
    poster.with_suffix(".png").unlink()
    print(f"wrote {target} ({LENGTH:.1f} s) and {poster}")


if __name__ == "__main__":
    main()
