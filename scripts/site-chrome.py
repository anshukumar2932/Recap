#!/usr/bin/env python3
"""Writes the shared header and footer into every page in docs/. Edit here, then run again."""
import pathlib, re

DOCS = pathlib.Path(__file__).resolve().parent.parent / "docs"
NAV = [("./", "Home"), ("./#features", "Features"), ("leetcode-linkedin/", "LinkedIn"),
       ("roadmap", "Roadmap"), ("blog/", "Blog"), ("troubleshooting", "Help")]
GH, REPO = "https://github.com/anshukumar2932", "https://github.com/anshukumar2932/Recap"
CUR = ' aria-current="page"'

def icon(p, name):
    return f'<img src="{p}assets/{name}.svg" alt="" width="18" height="18">'

def header(p, page):
    links = "".join(f'<a href="{p}{u}"{CUR if u == (re.sub(r"index\.html$|\.html$", "", page) or "./") else ""}>{t}</a>' for u, t in NAV)
    return f'''<header class="g-header site-header"><div class="sc-wrap sc-bar">
<a class="brand" href="{p}./"><img src="{p}assets/recap-logo.png" alt="Recap" width="80" height="28"></a>
<nav aria-label="Main navigation">{links}</nav>
<a class="sc-icon" href="{REPO}" aria-label="Recap on GitHub">{icon(p, "github")}</a>
<a class="sc-cta" href="{p}installation">Install free</a>
</div><div class="g-xp"></div></header>'''

def footer(p):
    col = lambda title, items: f'<nav aria-label="{title}"><h2>{title}</h2>' + "".join(f'<a href="{u}">{t}</a>' for u, t in items) + "</nav>"
    social = "".join(f'<li><a href="{u}">{icon(p, i)}{t}</a></li>' for u, i, t in [
        (GH, "github", "Anshu on GitHub"), ("https://www.linkedin.com/in/anshu-kumar-sde/", "linkedin", "Anshu on LinkedIn"),
        ("https://www.linkedin.com/company/recap-streak", "linkedin", "Recap on LinkedIn")])
    return f'''<footer class="g-footer site-footer"><div class="sc-wrap">
<div class="sc-grid">
<div><p class="sc-title">Keep your streak alive.</p><p>A free, open-source Chrome extension for LeetCode Daily Challenge reminders, GitHub sync and optional LinkedIn auto-posting.</p><a class="sc-cta" href="{p}installation">Install Recap</a></div>
{col("Product", [(p + "./#features", "Features"), (p + "installation", "Install"), (p + "roadmap", "Roadmap")])}
{col("Learn", [(p + "blog/", "Blog"), (p + "leetcode-linkedin/", "LeetCode to LinkedIn"), (p + "troubleshooting", "Help")])}
{col("Project", [(REPO, "Source code"), ("https://buymeacoffee.com/anshukumar2932", "Support Recap"), (p + "privacy", "Privacy"), (p + "terms", "Terms")])}
</div>
<ul class="sc-social">{social}</ul>
<p class="sc-legal">© 2026 Recap. GitHub, LinkedIn, LeetCode and Codeforces are trademarks of their respective owners. Recap is not affiliated with or endorsed by them.</p>
</div></footer>'''

for f in sorted(DOCS.rglob("*.html")):
    page = f.relative_to(DOCS).as_posix()
    if page == "linkedin.html":  # sign-in callback stays bare
        continue
    p = "../" * page.count("/")
    s = f.read_text(encoding="utf-8")
    for tag, html, anchor in [("header", header(p, page), r"<body[^>]*>"), ("footer", footer(p), r"(?=</body>)")]:
        pattern = rf'<{tag} class="g-{tag}.*?</{tag}>' if f'<{tag} class="g-{tag}' in s else rf"<{tag}>.*?</{tag}>" if tag == "footer" and "<footer>" in s else None
        html = html.replace('.././', '../')
        if pattern:
            s = re.sub(pattern, lambda m: html, s, count=1, flags=re.S)
        else:
            s = re.sub(anchor, lambda m: m.group(0) + "\n" + html + "\n", s, count=1)
    if "site-chrome.css" not in s:
        s = s.replace("</head>", f'<link rel="stylesheet" href="{p}assets/site-chrome.css">\n</head>', 1)
    f.write_text(s, encoding="utf-8")
