#!/usr/bin/env python3
"""pcsync.py: make the Limbus Browser's update carry the CURRENT Limbus Hub.

The browser (Windows app) downloads release/limbus-app.zip from the GitHub repository Pelltic440/limbus-broswer
(main branch) and uses the hub/ folder inside it as its start page. This script rebuilds that zip with the whole
current Hub (page, styles, every script and every data file), bumps the version, and updates the repository files.

usage:  python3 pcsync.py HUBDIR REPODIR [--notes "one sentence"] [--version X.Y.Z] [--check] [--force]

  HUBDIR   folder with the artifact's files:  index.html (a copy of docs/index.html.txt), app.css, js/*.js, data/*.js
  REPODIR  a clone of the update repository (it has app/, hub/ and release/)
  --check  only say whether the Hub differs from what the repository already ships; change nothing
  --force  release even if only date stamps (updatedAt / fetched) differ

The last line printed tells what happened:
  UNCHANGED                      the repository already ships exactly this Hub; nothing was written
  UNCHANGED stamps-only          only the updatedAt / fetched dates differ; nothing was written (saves repository size)
  DIFFERENT n                    (--check only) n files differ
  RELEASED x.y.z sha256 ...      new zip, json, app/hub, hub/ and app/package.json were written; commit and push them
  REFUSED reason                 something looked wrong; nothing was written (exit code 2)

Personal data never goes in: a file named seed.js, a seed script tag, or the owner's user id makes it refuse.
Everything else in the zip (the browser program, node_modules) is kept exactly as the current release has it.
"""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile, zipfile

VER_RE = re.compile(r"^\d{1,4}\.\d{1,4}\.\d{1,4}$")
FORBIDDEN_TEXT = [b"u_oo7a"]          # the owner's database user id prefix: must never ship in a public release
SKIP_NAMES = {"package-lock.json"}


def refuse(msg):
    print("REFUSED " + msg)
    sys.exit(2)


def sha256(b):
    return hashlib.sha256(b).hexdigest()


def read_tree(root, subs):
    """{relative path: bytes} for the Hub files under root."""
    out = {}
    for rel in ("index.html", "app.css"):
        p = os.path.join(root, rel)
        if not os.path.isfile(p):
            refuse("missing " + rel + " in " + root)
        out[rel] = open(p, "rb").read()
    for sub in subs:
        d = os.path.join(root, sub)
        if not os.path.isdir(d):
            refuse("missing folder " + sub + " in " + root)
        for n in sorted(os.listdir(d)):
            if n.endswith(".js"):
                out[sub + "/" + n] = open(os.path.join(d, n), "rb").read()
    return out


def validate(files):
    idx = files["index.html"].decode("utf-8", "replace")
    if not idx.startswith("<!DOCTYPE html>") or idx.lower().count("<html") != 1 or idx.lower().count("</body>") != 1:
        refuse("index.html is not the clean page shell (use docs/index.html.txt, never the served index.html)")
    refs = re.findall(r'(?:src|href)="((?:js|data)/[^"]+|app\.css)"', idx)
    if not refs:
        refuse("index.html loads no scripts")
    for r in refs:
        if r not in files:
            refuse("index.html loads " + r + " but that file is not in the Hub folder")
        if "seed" in r.lower():
            refuse("index.html loads a seed file (" + r + "): personal data must not be in a public release")
    for name in files:
        if os.path.basename(name).lower().startswith("seed"):
            refuse("a seed file is in the Hub folder (" + name + ")")
    for name, b in files.items():
        for bad in FORBIDDEN_TEXT:
            if bad in b:
                refuse(name + " contains the owner's user id; personal data must not be in a public release")
        if name.endswith(".js") and len(b) < 50:
            refuse(name + " looks empty")
    if b"var SHELL =" not in files["js/app.js"] or b"LCBExt" not in files["js/app.js"]:
        refuse("js/app.js is missing the browser (shell) mode or the feature loader")
    if b"data-a" not in files["js/app.js"] and b"data-a" not in b"".join(files.values()):
        refuse("the Hub files look incomplete")
    if shutil.which("node"):
        with tempfile.TemporaryDirectory() as t:
            for name, b in files.items():
                if name.endswith(".js"):
                    p = os.path.join(t, name.replace("/", "_"))
                    open(p, "wb").write(b)
                    r = subprocess.run(["node", "--check", p], capture_output=True, text=True)
                    if r.returncode != 0:
                        errs = [l for l in r.stderr.splitlines() if "Error" in l and not l.startswith("Node.js")]
                        refuse("syntax error in " + name + ": " + (errs[0] if errs else "see node --check")[:160])


def tree_of(folder):
    out = {}
    if not os.path.isdir(folder):
        return out
    for dp, _dn, fn in os.walk(folder):
        for n in fn:
            p = os.path.join(dp, n)
            out[os.path.relpath(p, folder).replace(os.sep, "/")] = open(p, "rb").read()
    return out


STAMP_RE = re.compile(rb'"(updatedAt|fetched)":"[^"]*"')


def unstamped(files):
    """The same files with the run-date stamps blanked, so a day with no real change compares equal."""
    return {k: (STAMP_RE.sub(rb'"\1":""', v) if k in ("data/feed.js", "data/tiersrc.js") else v) for k, v in files.items()}


def same(a, b):
    return set(a) == set(b) and all(a[k] == b[k] for k in a)


def write_tree(folder, files):
    if os.path.isdir(folder):
        shutil.rmtree(folder)
    for rel, b in files.items():
        p = os.path.join(folder, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "wb").write(b)


def bump(v):
    a, b, c = (int(x) for x in v.split("."))
    return "%d.%d.%d" % (a, b, c + 1)


def newer(a, b):
    return tuple(int(x) for x in a.split(".")) > tuple(int(x) for x in b.split("."))


def make_zip(folder, dest):
    names = []
    for dp, dn, fn in os.walk(folder):
        dn.sort()
        for n in sorted(fn):
            if n in SKIP_NAMES or n.endswith(".log"):
                continue
            names.append(os.path.join(dp, n))
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in names:
            z.write(p, os.path.relpath(p, folder).replace(os.sep, "/"))
    return len(names)


def main(argv):
    opts = {}
    it = iter(argv)
    for a in it:
        if a in ("--notes", "--version"):
            opts[a[2:]] = next(it, "")
        elif a == "--check":
            opts["check"] = True
        elif a == "--force":
            opts["force"] = True
    pos = []
    skip = False
    for a in argv:
        if skip:
            skip = False
            continue
        if a in ("--notes", "--version"):
            skip = True
            continue
        if a.startswith("--"):
            continue
        pos.append(a)
    if len(pos) != 2:
        print(__doc__)
        sys.exit(2)
    hubdir, repo = os.path.abspath(pos[0]), os.path.abspath(pos[1])
    rel_dir = os.path.join(repo, "release")
    zpath, jpath = os.path.join(rel_dir, "limbus-app.zip"), os.path.join(rel_dir, "limbus-app.json")
    for p in (zpath, jpath, os.path.join(repo, "app", "package.json")):
        if not os.path.isfile(p):
            refuse("repository is missing " + os.path.relpath(p, repo))

    new = read_tree(hubdir, ("js", "data"))
    validate(new)

    cur = json.load(open(jpath))
    cur_ver = str(cur.get("version", ""))
    if not VER_RE.match(cur_ver):
        refuse("current release version looks wrong: " + cur_ver)
    if sha256(open(zpath, "rb").read()) != str(cur.get("sha256", "")).lower():
        refuse("release/limbus-app.zip does not match the sha256 in limbus-app.json; fix the repository first")

    with tempfile.TemporaryDirectory() as t:
        pkg = os.path.join(t, "pkg")
        with zipfile.ZipFile(zpath) as z:
            for n in z.namelist():
                if n.startswith("/") or ".." in n.split("/") or ":" in n.split("/")[0]:
                    refuse("unsafe path in the current zip: " + n)
            z.extractall(pkg)
        if not os.path.isfile(os.path.join(pkg, "package.json")) or not os.path.isfile(os.path.join(pkg, "boot.js")):
            refuse("the current zip does not look like the browser app (package.json or boot.js missing)")
        old = tree_of(os.path.join(pkg, "hub"))
        if same(old, new):
            print("UNCHANGED")
            return
        stamps_only = same(unstamped(old), unstamped(new))
        if opts.get("check"):
            changed = sum(1 for k in set(old) | set(new) if old.get(k) != new.get(k))
            print("DIFFERENT %d%s" % (changed, " stamps-only" if stamps_only else ""))
            return
        if stamps_only and not opts.get("force"):
            print("UNCHANGED stamps-only")
            return

        ver = opts.get("version") or bump(cur_ver)
        if not VER_RE.match(ver) or not newer(ver, cur_ver):
            refuse("version %s is not newer than %s" % (ver, cur_ver))
        notes = (opts.get("notes") or "Hub refreshed: guides, Identities, tier lists and news.").strip()[:300]

        write_tree(os.path.join(pkg, "hub"), new)
        pj = os.path.join(pkg, "package.json")
        j = json.load(open(pj))
        j["version"] = ver
        open(pj, "w").write(json.dumps(j, indent=2) + "\n")

        tmpzip = os.path.join(t, "limbus-app.zip")
        count = make_zip(pkg, tmpzip)
        with zipfile.ZipFile(tmpzip) as z:
            if z.testzip() is not None:
                refuse("the new zip failed its own integrity test")
            names = z.namelist()
            if "package.json" not in names or "hub/index.html" not in names:
                refuse("the new zip is missing package.json or hub/index.html")
            if json.loads(z.read("package.json"))["version"] != ver:
                refuse("the new zip has the wrong version inside")
            if any(os.path.basename(n).lower().startswith("seed") for n in names):
                refuse("the new zip contains a seed file")
        size = os.path.getsize(tmpzip)
        if size > 50 * 1024 * 1024 or count > 5000:
            refuse("the new zip is too big for the browser's updater")
        digest = sha256(open(tmpzip, "rb").read())

        shutil.copyfile(tmpzip, zpath)
        manifest = {"version": ver, "sha256": digest, "notes": notes, "minElectron": cur.get("minElectron", "45.0.0")}
        open(jpath, "w").write(json.dumps(manifest, indent=2))
        # keep the repository's own copies in step with the zip
        write_tree(os.path.join(repo, "app", "hub"), new)
        write_tree(os.path.join(repo, "hub"), new)
        rp = os.path.join(repo, "app", "package.json")
        rj = json.load(open(rp))
        rj["version"] = ver
        open(rp, "w").write(json.dumps(rj, indent=2) + "\n")
        print("RELEASED %s sha256 %s files %d size %d" % (ver, digest, count, size))


if __name__ == "__main__":
    main(sys.argv[1:])
