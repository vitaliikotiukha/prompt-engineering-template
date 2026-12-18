import json
import subprocess
import sys
from pathlib import Path

IGNORED_DIRS = {".git", ".venv", "venv", "node_modules", "dist", "build", "__pycache__", ".cache"}
PRETTIER_EXTS = {".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".html"}
OXLINT_EXTS = {".ts", ".tsx", ".js", ".jsx"}


def _run_quiet(cmd: list[str], cwd: Path) -> None:
    subprocess.run(
        cmd,
        cwd=str(cwd),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        timeout=8,
        check=False,
    )


def _find_ruff(project_root: Path) -> Path | None:
    candidates = [
        project_root / "backend" / ".venv" / "Scripts" / "ruff.exe",
        project_root / "backend" / ".venv" / "bin" / "ruff",
    ]
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    return None


def _find_prettier(project_root: Path) -> Path | None:
    candidates = [
        project_root / "frontend" / "node_modules" / "prettier" / "bin" / "prettier.cjs",
        project_root / "backend" / "node_modules" / "prettier" / "bin" / "prettier.cjs",
    ]
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    return None


def _is_ignored(file_path: Path, project_root: Path) -> bool:
    try:
        rel_parts = file_path.relative_to(project_root).parts
    except ValueError:
        return True

    if any(part in IGNORED_DIRS for part in rel_parts):
        return True

    return len(rel_parts) >= 2 and rel_parts[0] == "backend" and rel_parts[1] == "data"


def _process_file(file_path: Path, project_root: Path) -> None:
    if not file_path.is_file() or _is_ignored(file_path, project_root):
        return

    suffix = file_path.suffix.lower()

    if suffix == ".py":
        ruff_bin = _find_ruff(project_root)
        if ruff_bin is not None:
            _run_quiet([str(ruff_bin), "check", "--fix", str(file_path)], cwd=project_root)
            _run_quiet([str(ruff_bin), "format", str(file_path)], cwd=project_root)
        return

    if suffix in OXLINT_EXTS:
        rel = file_path.relative_to(project_root)
        if rel.parts and rel.parts[0] == "frontend":
            oxlint_bin = project_root / "frontend" / "node_modules" / "oxlint" / "bin" / "oxlint"
            sub_cwd = project_root / "frontend"
            if oxlint_bin.is_file():
                _run_quiet(
                    ["node", str(oxlint_bin), "--fix", str(file_path.relative_to(sub_cwd))],
                    cwd=sub_cwd,
                )
        else:
            oxlint_bin = project_root / "backend" / "node_modules" / "oxlint" / "bin" / "oxlint"
            oxlint_cfg = project_root / "backend" / ".oxlintrc.json"
            if oxlint_bin.is_file() and oxlint_cfg.is_file():
                _run_quiet(
                    [
                        "node",
                        str(oxlint_bin),
                        "--fix",
                        "-c",
                        str(oxlint_cfg),
                        str(rel),
                    ],
                    cwd=project_root,
                )

    if suffix in PRETTIER_EXTS:
        prettier_bin = _find_prettier(project_root)
        prettier_cfg = project_root / ".prettierrc.json"
        prettier_ignore = project_root / ".prettierignore"
        if prettier_bin is not None and prettier_cfg.is_file():
            cmd = [
                "node",
                str(prettier_bin),
                "--write",
                "--config",
                str(prettier_cfg),
            ]
            if prettier_ignore.is_file():
                cmd.extend(["--ignore-path", str(prettier_ignore)])
            cmd.append(str(file_path))
            _run_quiet(cmd, cwd=project_root)


def main() -> None:
    try:
        raw_input = sys.stdin.read()
        if raw_input.strip():
            payload = json.loads(raw_input)
            if not payload.get("error"):
                args = payload.get("toolCall", {}).get("args", {})
                target = args.get("Path") or args.get("TargetFile")
                if isinstance(target, str) and target.strip():
                    project_root = Path(__file__).resolve().parents[2]
                    _process_file(Path(target).resolve(), project_root)
    except Exception:
        pass

    # PostToolUse contract expects an empty JSON object {} on stdout
    print(json.dumps({}))


if __name__ == "__main__":
    main()
