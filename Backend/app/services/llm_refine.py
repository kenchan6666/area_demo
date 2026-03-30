"""LLM post-processing to refine room names using architectural floor plan domain knowledge."""
from __future__ import annotations

import json
import logging
import os
import re

import httpx

logger = logging.getLogger(__name__)

# Domain context for LLM (architectural floor plan conventions)
_ARCH_DOMAIN = """
Common residential room names: Living Room, Family Room, Formal Living, Formal Dining, Eat-in Kitchen,
Kitchen, Pantry, Master Bedroom, Bedroom, Bath, 1/2 Bath, Laundry, Laundry Storage, Entrance, Foyer,
Office, Storage, Garage. Non-room annotations to ignore: BRH, BPH, dimension numbers, Stg (stairs).

Typical single-floor plans have ~7 rooms. Prefer mapping "Room N" to: Eat-in Kitchen, Pantry, Laundry Storage,
1/2 Bath, Entrance, Formal Living Formal Dining (or combined), Family.
"""



async def refine_room_names(
    rooms: list[dict],
) -> list[str] | None:
    """
    Call LLM to refine room names. Returns refined names or None if LLM unavailable/skip.
    Uses OPENAI_API_KEY (OpenAI) or OLLAMA_BASE_URL (local Ollama).
    """
    if not rooms:
        return None
    if os.environ.get("DISABLE_LLM_REFINE", "").lower() in ("1", "true", "yes"):
        return None

    api_key = os.environ.get("OPENAI_API_KEY")
    ollama_url = os.environ.get("OLLAMA_BASE_URL", "http://localhost:11434")
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini") if api_key else "llama3.2"

    if not api_key and not os.environ.get("OLLAMA_BASE_URL"):
        ollama_url = "http://localhost:11434"
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(f"{ollama_url}/api/tags")
                if r.status_code != 200:
                    return None
        except Exception:
            return None

    base_url = f"{ollama_url}/v1" if not api_key else "https://api.openai.com/v1"
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    room_list = [
        {"index": i, "name": r["name"], "area_sqft": r["area_sqft"]}
        for i, r in enumerate(rooms)
    ]

    user_content = f"""{_ARCH_DOMAIN}
Given these detected rooms from a floor plan (name may be wrong due to OCR/segmentation):
{json.dumps(room_list, indent=2)}

Refine names: fix OCR errors, replace "Room N" with likely names from context (Entrance, Family, etc.).
Output a JSON array of strings, one per room, same order. Example: ["Eat-in Kitchen","Pantry","1/2 Bath",...]
Return ONLY the JSON array, no other text."""

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(
                f"{base_url}/chat/completions",
                headers=headers,
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "You refine floor plan room names. Output only valid JSON."},
                        {"role": "user", "content": user_content},
                    ],
                    "temperature": 0.2,
                },
            )
            if r.status_code != 200:
                logger.warning("llm_refine: API error %s %s", r.status_code, r.text[:200])
                return None
            data = r.json()
            content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
    except Exception as e:
        logger.warning("llm_refine: %s", e)
        return None

    match = re.search(r"\[[\s\S]*\]", content)
    if not match:
        return None
    try:
        names = json.loads(match.group())
        if isinstance(names, list) and len(names) == len(rooms):
            logger.info("llm_refine: refined names=%s", names)
            return [str(n) for n in names]
    except json.JSONDecodeError:
        pass
    return None
