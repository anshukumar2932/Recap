#!/usr/bin/env python3
"""Interactive release pipeline (Python 3.8+, standard library only).

    python scripts/release.py             real release
    python scripts/release.py --dry-run   preview, changes no project files
"""
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

REPO = "anshukumar2932/Recap"
BRANCH = "main"
DRY = "--dry-run" in sys.argv[1:]

os.chdir(Path(__file__).resolve().parent.parent)
if hasattr(sys.stdout, "reconfigure"):  # old Windows consoles cannot print every character
    sys.stdout.reconfigure(errors="replace")


# ---------- helpers ----------
def step(title):
    print(f"\n=== {title} ===", flush=True)


def die(message):
    sys.exit(f"\nSTOP: {message}")


def ask(question, default=""):
    hint = f" [{default}]" if default else ""
    return input(f"{question}{hint}: ").strip() or default


def yes(question, default=False):
    answer = ask(f"{question} ({'Y/n' if default else 'y/N'})").lower()
    return answer.startswith("y") if answer else default


def run(*command, capture=False):
    # shutil.which finds npm.cmd / npx.cmd on Windows.
    program = shutil.which(command[0])
    if not program:
        return subprocess.CompletedProcess(command, 127, "", "")
    return subprocess.run(
        [program, *command[1:]], capture_output=capture,
        text=True, encoding="utf-8", errors="replace",
    )


def git(*args):
    return (run("git", *args, capture=True).stdout or "").strip()


def must(*command, hint=""):
    sys.stdout.flush()
    if run(*command).returncode != 0:
        die(f'"{" ".join(command)}" failed. {hint}')


def read(path):
    with open(path, encoding="utf-8", newline="") as handle:  # keep line endings as they are
        return handle.read()


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="") as handle:
        handle.write(text)


def number(version):
    return tuple(int(part) for part in version.split("."))


def main():
    # ---------- 0. checks ----------
    step("0. Checks")
    problems = []
    conflicts = git("grep", "-lE", "^(<<<<<<< |>>>>>>> )", "--", ".", ":!dist")
    if conflicts:
        problems.append("Unresolved merge conflicts in:\n    " + conflicts.replace("\n", "\n    "))
    if git("branch", "--show-current") != BRANCH:
        problems.append(f"You are not on {BRANCH}.")
    if git("status", "--porcelain", "--untracked-files=no"):
        problems.append("Uncommitted changes. Commit or stash them first.")
    if run("git", "fetch", "--tags", "origin", capture=True).returncode != 0:
        problems.append("Cannot fetch from origin.")
    elif int(git("rev-list", "--count", f"HEAD..origin/{BRANCH}") or 0) > 0:
        problems.append("Behind origin. Run git pull first.")
    has_gh = run("gh", "auth", "status", capture=True).returncode == 0
    if not has_gh:
        print("Note: GitHub CLI is missing or not signed in; you will upload the release by hand.")
    if problems:
        for problem in problems:
            print(f"  ! {problem}")
        if not DRY:
            die("Fix the problems above and run again.")
    else:
        print("All good.")

    # ---------- 1. documents ----------
    step("1. Documents")
    tags = [t[1:] for t in git("tag", "--list", "v*").split("\n") if re.fullmatch(r"v\d+\.\d+\.\d+", t)]
    released = max(tags, key=number, default="0.0.0")

    # Text that talks about history must keep the old number.
    history_before = re.compile(
        r'(new in|live in|features in|updated in|enhanced in|since|updating to|released-badge">)'
        r"\s*(recap\s*)?$", re.I)
    history_after = re.compile(r"^\s*(introduces|introduced|added|or earlier|or later)", re.I)
    old_version = re.compile(rf"(?<![\d.]){re.escape(released)}(?!\.?\d)")

    def bump(text, new_version):
        count, kept = 0, []

        def replace(match):
            nonlocal count
            before = re.sub(r"v$", "", text[max(0, match.start() - 40):match.start()])
            after = text[match.end():match.end() + 30]
            if history_before.search(before) or history_after.search(after):
                line = text.count("\n", 0, match.start()) + 1
                context = " ".join((before[-30:] + match[0] + after).split())
                kept.append(f"{line}  ...{context}")
                return match[0]
            count += 1
            return new_version

        return old_version.sub(replace, text), count, kept

    # Release notes and old READMEs are history; sitemaps are handled for you.
    listed = git("ls-files", "*.md", "docs/*.html", "docs/*.txt", "docs/*.json").split("\n")
    documents = sorted(
        (f for f in listed if f and f != "docs/vercel.json"
         and not re.match(r"(\.github/|RELEASE_NOTES|README_v)", f)),
        key=lambda f: (f != "README.md", f.lower()),
    )
    auto = [f == "README.md" or bump(read(f), "x")[1] > 0 for f in documents]
    for index, (name, is_auto) in enumerate(zip(documents, auto), 1):
        print(f"  {index:>2}. {'[auto]   ' if is_auto else '[by hand]'} {name}")
    print("\n[auto] = the script updates it. [by hand] = the script waits while you edit it.")

    def choose_documents():
        while True:
            answer = ask("Which documents? Numbers like 1,3,5-8, or all, auto, none", "auto").lower()
            if answer == "none":
                return []
            if answer == "all":
                return documents
            if answer == "auto":
                return [f for f, is_auto in zip(documents, auto) if is_auto]
            picked, valid = set(), True
            for part in filter(None, re.split(r"[,\s]+", answer)):
                match = re.fullmatch(r"(\d+)(?:-(\d+))?", part)
                first, last = (int(match[1]), int(match[2] or match[1])) if match else (0, 0)
                if not 1 <= first <= last <= len(documents):
                    valid = False
                    break
                picked.update(range(first - 1, last))
            if valid and picked:
                return [documents[i] for i in sorted(picked)]
            print("I did not understand that. Try again.")

    selected = choose_documents()
    print(f"Selected {len(selected)} of {len(documents)}.")

    # ---------- 2. version ----------
    step("2. Version")
    package_version = json.loads(read("package.json"))["version"]
    major, minor, patch = number(released)
    # If package.json was bumped but never tagged, that is the obvious next release.
    if number(package_version) > number(released):
        suggested = package_version
    else:
        suggested = f"{major}.{minor}.{patch + 1}"
    print(f"Last released: {released}   package.json: {package_version}")
    print(f"patch {major}.{minor}.{patch + 1}  |  minor {major}.{minor + 1}.0  |  major {major + 1}.0.0")
    version = ask("New version", suggested)
    version = version[1:] if version.startswith("v") else version
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        die("Version must look like 1.2.0")
    if number(version) <= number(released):
        die(f"{version} is not newer than the released {released}.")
    tag = f"v{version}"

    # ---------- 3. release notes ----------
    step("3. Release notes")
    notes_file = f"RELEASE_NOTES_{version}.md"
    if Path(notes_file).exists():
        print(f"Using the existing {notes_file}")
    elif DRY:
        print(f"Would create {notes_file}")
    else:
        since = "HEAD" if released == "0.0.0" else f"v{released}..HEAD"
        log = git("log", "--no-merges", "--pretty=- %s", since).replace("-->", "->")
        today_text = datetime.date.today()
        write(notes_file, f"""# Recap {tag}

## Major features
-

## Security improvements
-

## Bug fixes
-

## UI/UX improvements
-

## Installation
1. Download `Recap-{tag}.zip` and extract it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click Load unpacked and select the extracted folder.

## Version details
- Version: {version}
- Release date: {today_text:%B} {today_text.day}, {today_text.year}
- Previous: {released}

<!-- Commits since v{released}. Move what matters above, then delete this block.
{log}
-->
""")
        ask(f"Created {notes_file}. Edit and save it, then press Enter")
    notes = re.sub(r"<!--.*?-->", "", read(notes_file), flags=re.S) if Path(notes_file).exists() else ""
    if not DRY and re.search(r"^-[ \t\r]*$", notes, re.M):
        die(f'{notes_file} still has empty "-" bullets. Fill or delete them, then run again.')

    # ---------- 4. apply changes ----------
    step("4. Apply changes")
    edits, skipped = {}, []

    def current(path):
        return edits[path] if path in edits else read(path)

    def change(path, text):
        if text != current(path):
            edits[path] = text

    # Replace only the first "version" fields, so formatting is preserved.
    for path, count in (("package.json", 1), ("public/manifest.json", 1), ("package-lock.json", 2)):
        change(path, re.sub(r'("version":\s*")\d+\.\d+\.\d+(")',
                            lambda m: m[1] + version + m[2], read(path), count=count))

    for path in selected:
        if path == "README.md":
            continue
        text, _, kept = bump(read(path), version)
        change(path, text)
        skipped += [f"{path}:{line}" for line in kept]

    # Sitemap dates for the pages that changed.
    today = datetime.date.today().isoformat()
    pages = {re.sub(r"(index)?\.html$", "", f[5:]) for f in edits
             if f.startswith("docs/") and f.endswith(".html")}

    def stamp(match):
        return match[1] + today if re.sub(r"\.html$", "", match[2]) in pages else match[0]

    for sitemap in ("docs/sitemap.xml", "docs/sitemap-vercel.xml"):
        if Path(sitemap).exists():
            change(sitemap, re.sub(
                r"(<loc>https?://[^/<]+/(?:Recap/)?([^<]*)</loc>\s*<lastmod>)[^<]*", stamp, read(sitemap)))

    # README: one "What's new" block, rewritten on every release.
    if "README.md" in selected:
        bullets = [line for line in notes.splitlines() if re.match(r"\s*[-*] \S", line)][:6]
        highlights = "\n".join(bullets) or "- See the release notes."
        block = f"""<!-- release:start -->
## What's new in {tag}

{highlights}

[Download {tag}](https://github.com/{REPO}/releases/download/{tag}/Recap-{tag}.zip) | [Full release notes]({notes_file})
<!-- release:end -->"""
        readme = read("README.md")
        marked = re.compile(r"<!-- release:start -->.*?<!-- release:end -->", re.S)
        if marked.search(readme):
            change("README.md", marked.sub(lambda m: block, readme, count=1))
        elif "## Why use Recap" in readme:
            change("README.md", readme.replace("## Why use Recap", f"{block}\n\n## Why use Recap", 1))
        else:
            change("README.md", f"{readme}\n{block}\n")

    for path in edits:
        print(f"  {path}")
    if skipped:
        print("\nKept as history, check these by hand:\n  " + "\n  ".join(skipped))
    if DRY:
        print("\nDry run finished. Nothing was changed.")
        return
    if not yes("\nApply these changes?", True):
        die("Nothing changed.")
    for path, text in edits.items():
        write(path, text)

    manual = [f for f in selected if f not in edits]
    for index, path in enumerate(manual, 1):
        ask(f"({index}/{len(manual)}) Edit and save {path}, then press Enter")

    # ---------- 5. build and test ----------
    step("5. Build and test")
    undo = "To undo the file edits: git checkout -- ."
    if not yes("Build and test now?", True):
        die(f"Stopped before the build. {undo}")
    if not Path("node_modules").exists():
        must("npm", "ci", hint=undo)
    must("npm", "run", "build", hint=undo)
    must("npm", "test", hint=undo)
    if json.loads(read("dist/manifest.json"))["version"] != version:
        die(f"dist/manifest.json is not {version}. {undo}")

    # ---------- 6. package ----------
    step("6. Package")
    Path("release").mkdir(exist_ok=True)
    asset = Path("release") / f"Recap-{tag}.zip"
    with zipfile.ZipFile(asset, "w", zipfile.ZIP_DEFLATED) as archive:
        for file in sorted(Path("dist").rglob("*")):
            if file.is_file():  # manifest.json sits at the zip root
                archive.write(file, file.relative_to("dist").as_posix())
    checksum = Path(f"{asset}.sha256")
    write(checksum, f"{hashlib.sha256(asset.read_bytes()).hexdigest()}  {asset.name}\n")
    print(f"{asset}  {asset.stat().st_size / 1000:.0f} KB")

    # ---------- 7. publish ----------
    step("7. Publish")
    sys.stdout.flush()
    run("git", "status", "--short")
    print("\nTip: load the dist/ folder in chrome://extensions and try it now.")
    if ask(f"Type {tag} to commit, tag, push and publish") != tag:
        die(f"Not published. {undo}")
    must("git", "add", "-u")
    must("git", "add", notes_file)
    must("git", "commit", "-m", f"release: {tag}")
    must("git", "tag", "-a", tag, "-m", f"Recap {tag}")
    # Tag first, branch last: the website only goes live once the download link exists.
    must("git", "push", "origin", tag, hint=f"Then run: git push origin {tag}")
    gh_command = ["gh", "release", "create", tag, str(asset), str(checksum), "--repo", REPO,
                  "--verify-tag", "--title", f"Recap {tag}", "--notes-file", notes_file]
    later = f"Finish with:\n  {subprocess.list2cmdline(gh_command)}\n  git push origin {BRANCH}"
    if has_gh:
        must(*gh_command, hint=later)
    else:
        print(f"Create the release at https://github.com/{REPO}/releases/new?tag={tag}")
        print(f"Attach {asset} and {checksum}, and paste {notes_file}.")
        if not yes("Is the release published?"):
            die(f"When it is, run: git push origin {BRANCH}")
    must("git", "push", "origin", BRANCH, hint=f"Run: git push origin {BRANCH}")

    # ---------- 8. LinkedIn sign-in worker ----------
    step("8. Cloudflare worker")
    changed = git("diff", "--name-only", f"v{released}", "HEAD", "--",
                  "worker/linkedin-oauth-worker.js", "wrangler.jsonc")
    print(f"Changed since v{released}:\n{changed}" if changed else "No worker changes since the last release.")
    if yes("Deploy the LinkedIn worker now?"):
        must("npx", "wrangler", "deploy")

    print(f"\nDone: https://github.com/{REPO}/releases/tag/{tag}")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        die("Cancelled. Check git status before running again.")