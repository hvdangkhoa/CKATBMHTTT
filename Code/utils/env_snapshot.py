"""Ghi nhận thông tin phần cứng, hệ điều hành và khóa phiên bản thư viện vào Code/env_info.json và Code/requirements.txt."""

from __future__ import annotations

import importlib.metadata
import json
import os
import platform
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT / "Code" / "config.yaml"

CORE_PACKAGES = [
    "numpy",
    "scipy",
    "pandas",
    "scikit-learn",
    "xgboost",
    "cryptography",
    "matplotlib",
    "PyYAML",
    "httpx",
    "pytest",
    "joblib",
]


def get_windows_hw() -> dict:
    hw = {
        "cpu_name": platform.processor(),
        "logical_cores": os.cpu_count(),
        "total_ram_bytes": None,
    }
    if platform.system() == "Windows":
        try:
            out = subprocess.check_output(
                [
                    "powershell",
                    "-NoProfile",
                    "-Command",
                    "(Get-CimInstance Win32_Processor | Select-Object -First 1 Name,NumberOfCores,NumberOfLogicalProcessors,MaxClockSpeed | ConvertTo-Json -Compress)",
                ],
                text=True,
                timeout=10,
            ).strip()
            if out:
                cpu = json.loads(out)
                hw["cpu_name"] = cpu.get("Name", hw["cpu_name"])
                hw["physical_cores"] = cpu.get("NumberOfCores")
                hw["logical_cores"] = cpu.get("NumberOfLogicalProcessors", hw["logical_cores"])
                hw["max_clock_mhz"] = cpu.get("MaxClockSpeed")
        except Exception:
            pass
        try:
            out = subprocess.check_output(
                [
                    "powershell",
                    "-NoProfile",
                    "-Command",
                    "(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory",
                ],
                text=True,
                timeout=10,
            ).strip()
            if out.isdigit():
                hw["total_ram_bytes"] = int(out)
                hw["total_ram_gb"] = round(int(out) / (1024 ** 3), 2)
        except Exception:
            pass
    return hw


def main() -> None:
    cfg = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))
    locked: dict[str, str] = {}
    req_lines: list[str] = [
        "# Locked dependencies for DT083 (Casino et al., 2025 reproduction)",
        f"# Python {platform.python_version()} on {platform.platform()}",
    ]
    for pkg in CORE_PACKAGES:
        try:
            ver = importlib.metadata.version(pkg)
        except importlib.metadata.PackageNotFoundError:
            ver = "NOT_INSTALLED"
        locked[pkg] = ver
        if ver != "NOT_INSTALLED":
            req_lines.append(f"{pkg}=={ver}")

    req_path = ROOT / "Code" / "requirements.txt"
    req_path.write_text("\n".join(req_lines) + "\n", encoding="utf-8")

    env_info = {
        "captured_at_utc": datetime.now(timezone.utc).isoformat(),
        "seed": cfg.get("seed"),
        "python_version": sys.version,
        "platform": platform.platform(),
        "machine": platform.machine(),
        "hardware": get_windows_hw(),
        "packages": locked,
    }
    env_path = ROOT / "Code" / "env_info.json"
    env_path.write_text(json.dumps(env_info, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"Saved {req_path}")
    print(f"Saved {env_path}")
    print(json.dumps(env_info, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
