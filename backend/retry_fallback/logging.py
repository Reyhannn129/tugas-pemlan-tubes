from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


class JsonAttemptLogger:
    def __init__(self, path: str | Path = "logs/ai-evaluator.jsonl") -> None:
        self.path = Path(path)

    def log(
        self,
        *,
        service: str,
        attempt: int,
        status: str,
        error: str | None,
        fallback: bool,
    ) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "service": service,
            "attempt": attempt,
            "status": status,
            "error": error,
            "fallback": fallback,
        }
        with self.path.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(payload, ensure_ascii=False) + "\n")
