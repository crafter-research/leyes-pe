"""Console entry point for `leyes-pe`.

The engine and CLI live in one file, `py/lint.py`. The wheel ships that file as `leyes_pe/_lint.py`
next to `leyes_pe/data/{lint-index,congreso}.json` (see pyproject.toml), so an installed `leyes-pe`
and `python3 py/lint.py` run the same code. In a source checkout without an install, this module
loads `py/lint.py` directly.
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path
from types import ModuleType


def _engine() -> ModuleType:
    try:
        from leyes_pe import _lint
    except ImportError:
        pass
    else:
        return _lint
    cached = sys.modules.get("leyes_pe._lint")
    if cached is not None:
        return cached
    src = Path(__file__).resolve().parent.parent / "py" / "lint.py"
    if not src.is_file():
        sys.stderr.write("leyes-pe: error[DATA_NOT_FOUND]: engine missing (expected leyes_pe/_lint.py or py/lint.py)\n")
        raise SystemExit(3)
    spec = importlib.util.spec_from_file_location("leyes_pe._lint", src)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def main(argv: list[str] | None = None) -> int:
    return _engine().main(argv)


if __name__ == "__main__":
    raise SystemExit(main())
