"""Room name text validation - filter garbage OCR before adoption."""
from __future__ import annotations

import re


def is_valid_room_name(text: str | None, *, confidence: float | None = None) -> bool:
    """
    OCR 房間名是否可採用。
    - 過長無空格亂碼、特殊字元比例高、不像房間詞 → 垃圾
    - confidence < 0.5 時更嚴格
    """
    if not text or not text.strip():
        return False
    t = text.strip()
    if len(t) < 2:
        return False
    # 過長且無空格，像是亂碼
    if len(t) > 20 and " " not in t:
        return False
    # 特殊字元比例過高
    special = sum(1 for c in t if not c.isalnum() and c not in " -'_")
    if len(t) > 0 and special / len(t) > 0.4:
        return False
    # 純數字或純符號
    if t.replace(".", "").replace(",", "").isdigit():
        return False
    # 常見房間詞允許（Living, Kitchen, Bedroom 等）
    room_like = re.search(r"[\w\s]{2,20}", t)
    if not room_like or len(room_like.group().strip()) < 2:
        return False
    # 連續無意義字元（如 oxxvTnywux）
    alpha = re.sub(r"[^a-zA-Z]", "", t)
    if len(alpha) >= 6 and not _looks_like_word(alpha):
        return False
    if confidence is not None and confidence < 0.5 and len(t) > 8:
        return False
    return True


def _looks_like_word(s: str) -> bool:
    """簡單啟發：是否像英文單字（含常見房間詞）。"""
    if len(s) < 3:
        return True
    s = s.lower()
    known = {"room", "living", "kitchen", "bedroom", "bath", "dining", "office", "study", "entrance", "hall", "stor", "garage", "patio", "balcony", "laundry", "utility"}
    for w in known:
        if w in s or s in w:
            return True
    # 元音比例
    vowels = sum(1 for c in s if c in "aeiou")
    if len(s) > 0 and vowels / len(s) < 0.2:
        return False
    return True


def sanitize_room_name_for_display(text: str | None) -> str | None:
    """若文本不可用，回傳 None；否則回傳清理後的文字。"""
    if not is_valid_room_name(text):
        return None
    return text.strip()[:50]
