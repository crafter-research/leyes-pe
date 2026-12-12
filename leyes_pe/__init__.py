"""leyes-pe: agent-first, read-only CLI over the leyes-pe SPIJ index and the Congreso monitor."""

from __future__ import annotations

__all__ = ["main"]


def main(argv: list[str] | None = None) -> int:
    from leyes_pe.cli import main as _main

    return _main(argv)


def __getattr__(name: str):
    if name == "__version__":
        from leyes_pe.cli import _engine

        return _engine().__version__
    raise AttributeError(f"module 'leyes_pe' has no attribute {name!r}")
