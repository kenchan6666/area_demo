#!/usr/bin/env python3
"""
打包專案與依賴，供國內伺服器離線安裝。
輸出：backend_server_bundle.zip（含源碼、pip 離線包、安裝腳本）

使用：在 backend 目錄執行
  poetry run python scripts/bundle_for_server.py [--no-data] [--platform linux|win]

選項：
  --no-data   排除 cubicasa5k 數據集（若服務器已有）
  --platform  目標平台：linux（預設）, win
"""
from __future__ import annotations

import argparse
import platform as sys_platform
import shutil
import subprocess
import sys
from pathlib import Path

# 腳本所在目錄 = backend/scripts/
_SCRIPTS_DIR = Path(__file__).resolve().parent
_BACKEND_DIR = _SCRIPTS_DIR.parent
_BUNDLE_DIR = _BACKEND_DIR / "_bundle_output"
_PACKAGES_DIR = _BUNDLE_DIR / "packages"


def run(cmd: list[str], cwd: Path | None = None) -> None:
    r = subprocess.run(cmd, cwd=cwd or _BACKEND_DIR, check=False)
    if r.returncode != 0:
        print(f"Command failed: {cmd}")
        sys.exit(1)


def main() -> None:
    parser = argparse.ArgumentParser(description="打包專案供伺服器離線安裝")
    parser.add_argument(
        "--no-data",
        action="store_true",
        help="排除 cubicasa5k 數據集（節省體積）",
    )
    parser.add_argument(
        "--platform",
        choices=["linux", "win"],
        default="linux",
        help="目標平台（linux=伺服器常用, win=Windows）",
    )
    args = parser.parse_args()

    target_platform = args.platform
    # pip 平台標識
    if target_platform == "linux":
        plat = "manylinux2014_x86_64"
    else:
        plat = "win_amd64"

    print("=== 打包專案供伺服器離線安裝 ===\n")
    print(f"  目標平台: {target_platform}")
    print(f"  包含數據: {not args.no_data}")
    print(f"  輸出目錄: {_BUNDLE_DIR}\n")

    _BUNDLE_DIR.mkdir(parents=True, exist_ok=True)
    _PACKAGES_DIR.mkdir(parents=True, exist_ok=True)

    # 1. 導出 requirements（Poetry 2.x 無內建 export，直接用 pip freeze）
    req_file = _BUNDLE_DIR / "requirements.txt"
    print("[1/4] 導出依賴...")
    r = subprocess.run(
        [
            "poetry",
            "export",
            "-f",
            "requirements.txt",
            "--without-hashes",
            "--with",
            "train",
            "-o",
            str(req_file),
        ],
        cwd=_BACKEND_DIR,
        capture_output=True,
        check=False,
    )
    if r.returncode != 0 or not req_file.exists():
        print("  (poetry export 不可用，使用 pip freeze)")
        r2 = subprocess.run(
            [sys.executable, "-m", "pip", "freeze"],
            cwd=_BACKEND_DIR,
            capture_output=True,
            text=True,
            check=False,
        )
        if r2.returncode != 0:
            print(f"pip freeze failed: {r2.stderr}")
            sys.exit(1)
        req_file.write_text(r2.stdout, encoding="utf-8")

    # 2. 下載離線包（含依賴，指定目標平台）
    # pip 要求 --platform 時必須用 --only-binary=:all:。contourpy 1.3.3 無 manylinux，改用 1.3.2
    print("[2/4] 下載 pip 離線包...")
    py_ver = f"3{sys.version_info.minor}"
    req_text = req_file.read_text(encoding="utf-8")
    req_relaxed = []
    for line in req_text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            req_relaxed.append(line)
            continue
        if "contourpy==" in line:
            req_relaxed.append("contourpy==1.3.2")
        elif "numpy==" in line:
            req_relaxed.append("numpy>=2.0.0,<2.3")  # 2.4.x 無 manylinux wheel
        elif "PyMuPDF==" in line or "pymupdf==" in line:
            req_relaxed.append("PyMuPDF>=1.25.0,<1.27")  # 1.27.x 無 manylinux wheel
        elif "RapidFuzz==" in line or "rapidfuzz==" in line:
            req_relaxed.append("RapidFuzz>=3.10.0,<3.14")  # 3.14.x 無 manylinux wheel
        elif "scikit-image==" in line or "scikit_image==" in line:
            req_relaxed.append("scikit-image>=0.24.0,<0.26")  # 0.26.x 無 manylinux wheel
        elif "scipy==" in line:
            req_relaxed.append("scipy>=1.15.0,<1.17")  # 1.17.x 無 manylinux wheel
        elif "torch==" in line:
            # torch+cu121 需從 PyTorch index 下載
            req_relaxed.append("torch>=2.4.0,<2.6")
        else:
            req_relaxed.append(line)
    req_file.write_text("\n".join(req_relaxed), encoding="utf-8")

    # 先下載非 torch 依賴（torch 需從 PyTorch 專用 index）
    req_no_torch = _BUNDLE_DIR / "requirements_no_torch.txt"
    req_no_torch.write_text(
        "\n".join(
            l for l in req_relaxed if l and not l.startswith("#") and "torch" not in l.lower()
        ),
        encoding="utf-8",
    )
    run(
        [
            sys.executable,
            "-m",
            "pip",
            "download",
            "-r",
            str(req_no_torch),
            "-d",
            str(_PACKAGES_DIR),
            "--python-version",
            py_ver,
            "--platform",
            plat,
            "--only-binary=:all:",
        ]
    )

    # 再單獨從 PyTorch index 下載 torch CUDA 版（torch 依賴如 sympy 從 PyPI）
    py_index = "https://download.pytorch.org/whl/cu121"
    print("  下載 torch (CUDA 12.1)...")
    run(
        [
            sys.executable,
            "-m",
            "pip",
            "download",
            "torch>=2.4.0,<2.6",
            "-d",
            str(_PACKAGES_DIR),
            "--python-version",
            py_ver,
            "--platform",
            plat,
            "--only-binary=:all:",
            "--index-url",
            py_index,
            "--extra-index-url",
            "https://pypi.org/simple",
        ]
    )

    # 3. 複製源碼與必要檔案
    print("[3/4] 複製源碼...")
    to_copy = [
        ("app", "app"),
        ("cubicasa5k", "cubicasa5k"),
        ("tests", "tests"),
        ("pyproject.toml", "pyproject.toml"),
        ("poetry.lock", "poetry.lock"),
    ]
    for src, dst in to_copy:
        src_path = _BACKEND_DIR / src
        dst_path = _BUNDLE_DIR / dst
        if not src_path.exists():
            continue
        if args.no_data and src == "cubicasa5k":
            # 只複製代碼，排除 cubicasa5k/cubicasa5k 數據目錄
            def _ignore(d: str, names: list[str]) -> list[str]:
                out = [n for n in names if n in ("__pycache__", ".git") or n.endswith(".pyc")]
                if Path(d).resolve() == src_path.resolve() and "cubicasa5k" in names:
                    out.append("cubicasa5k")
                return out

            shutil.copytree(src_path, dst_path, ignore=_ignore, dirs_exist_ok=True)
            continue
        if src_path.is_dir():
            shutil.copytree(
                src_path,
                dst_path,
                ignore=shutil.ignore_patterns("__pycache__", "*.pyc", ".git"),
                dirs_exist_ok=True,
            )
        else:
            shutil.copy2(src_path, dst_path)

    # 4. 寫入安裝腳本
    print("[4/4] 寫入安裝腳本...")
    install_sh = _BUNDLE_DIR / "install_offline.sh"
    install_sh.write_text(
        """#!/bin/bash
# 國內伺服器離線安裝腳本
set -e
cd "$(dirname "$0")"
echo "=== 離線安裝依賴 ==="
pip install --no-index --find-links=./packages -r requirements.txt
echo "=== 完成 ==="
echo "訓練命令: python -m cubicasa5k.train --max-samples 0 --device cuda"
""",
        encoding="utf-8",
    )
    (_BUNDLE_DIR / "install_offline.ps1").write_text(
        """# Windows 離線安裝
Set-Location $PSScriptRoot
pip install --no-index --find-links=./packages -r requirements.txt
""",
        encoding="utf-8",
    )
    (_BUNDLE_DIR / "README_服務器安裝.txt").write_text(
        """伺服器離線安裝說明
==================

1. 將整份 _bundle_output 目錄上傳到伺服器（或解壓 backend_server_bundle.zip）

2. 安裝依賴（無需聯網）：
   Linux:
     chmod +x install_offline.sh
     ./install_offline.sh
   Windows:
     .\\install_offline.ps1

3. 若有 Poetry，也可：
   pip install --no-index --find-links=./packages -r requirements.txt
   poetry install --no-root  # 或直接 pip 即可

4. 訓練：
   python -m cubicasa5k.train --max-samples 0 --size 512 --epochs 40 --device cuda

5. 若 --no-data 打包，需將 cubicasa5k 數據集單獨放到 cubicasa5k/cubicasa5k/ 下
""",
        encoding="utf-8",
    )

    # 5. 打包為 zip
    zip_name = _BACKEND_DIR / "backend_server_bundle.zip"
    print(f"\n壓縮為 {zip_name} ...")
    shutil.make_archive(
        str(zip_name).replace(".zip", ""),
        "zip",
        _BUNDLE_DIR.parent,
        _BUNDLE_DIR.name,
    )

    print(f"\n完成。輸出：{zip_name}")
    print("請將此 zip 上傳至百度網盤，在伺服器下載後解壓執行 install_offline.sh")
    print("\n百度網盤上傳方式：")
    print("  - 網頁版：pan.baidu.com 手動上傳")
    print("  - API：需在 百度智能雲 申請 Access Key，使用 bypy 或 REST API 上傳")
    print("  - bypy：pip install bypy && bypy upload backend_server_bundle.zip")


if __name__ == "__main__":
    main()
