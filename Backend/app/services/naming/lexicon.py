"""Production: 中英文房間名稱 lexicon，用於語義加分與 predicted_room_type_hint。
OCR 命中 lexicon → 提升 semantic_role_confidence、生成 predicted_room_type_hint。
幾何/結構為主，OCR 名稱為輔助；不允許 OCR 覆蓋分割結果。
"""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from typing import List, Tuple

logger = logging.getLogger(__name__)

# 統一語義 hint 值（低風險 hint）
HINT_MASTER_BEDROOM = "possible_master_bedroom"
HINT_BEDROOM = "possible_bedroom"
HINT_LIVING_DINING = "possible_living_dining"
HINT_KITCHEN = "possible_kitchen"
HINT_BATHROOM = "possible_bathroom"
HINT_STORAGE = "possible_storage"
HINT_CORRIDOR = "possible_corridor"

# 每類別的 (正規化 pattern / 顯示名) 列表；支援大小寫、簡繁
_LEXICON: List[Tuple[str, str, str]] = []  # (hint, pattern, lang)


def _add_en(hint: str, *variants: str) -> None:
    for v in variants:
        pat = re.escape(v.strip())
        _LEXICON.append((hint, f"(?i)\\b{pat}\\b", "en"))


def _add_zh(hint: str, *variants: str) -> None:
    for v in variants:
        pat = re.escape(v.strip())
        _LEXICON.append((hint, pat, "zh"))


def _normalize_zh_text(s: str) -> str:
    """Normalize Chinese OCR text for robust lexicon match."""
    if not s:
        return ""
    out = s
    # Remove spaces and common separators/noises between Chinese chars.
    out = re.sub(r"[\s\.\,\;\:\-\_\·\•\|\/\\\(\)\[\]\{\}\+\&]+", "", out)
    return out


# 順序：較長/較特異的 pattern 先（避免 MASTER BED RM 先匹配 BED RM）

# 1. master bedroom（必須在 bedroom 前）
_add_en(
    HINT_MASTER_BEDROOM,
    "MASTER BED RM",
    "MASTER BED RM.",
    "MASTER BEDROOM",
    "MASTER",  # OCR 常把 "MASTER BED RM" 拆成單詞
    "Master Bedroom",
    "master bedroom",
)
_add_zh(
    HINT_MASTER_BEDROOM,
    "主人房",
    "主人套房",
    "主人",  # Google OCR 常把「主人房」截成「主人」
    "主臥",
    "主卧",
    "主卧室",
    "主臥房",
    "主卧房",
    "主臥室",
    "大房",
)

# 2. bedroom（含 OCR 常見誤讀；RM 單獨出現常為 BED RM. 被拆字）
_add_en(HINT_BEDROOM, "BED RM", "BED RM.", "BEDROOM", "BED ROOM", "BED", "BBD", "Bedroom", "bedroom", "RM")
_add_zh(
    HINT_BEDROOM,
    "睡房",
    "睡房间",
    "房間",
    "房间",
    "客房",
    "卧室",
    "卧房",
    "臥室",
    "臥房",
    "书房",
    "書房",
)

# 3. living / dining（& DINING 先於單詞；含 OCR 常見誤讀 LIVINC/LIVIIG）
_add_en(
    HINT_LIVING_DINING,
    "LIVING & DINING",
    "LIVING AND DINING",
    "LIVING DINING",
    "LIVING",
    "LIVINC",
    "LIVIIG",
    "DINING",
    "Living",
    "Dining",
)
_add_zh(
    HINT_LIVING_DINING,
    "客飯廳",
    "客饭厅",
    "客餐廳",
    "客餐厅",
    "客飯",
    "客饭",
    "客廳",
    "客厅",
    "飯廳",
    "饭厅",
    "餐廳",
    "餐厅",
    "起居室",
    "起居",
    "客廳飯廳",
    "客厅饭厅",
)

# 4. kitchen
_add_en(HINT_KITCHEN, "KIT", "KITCHEN", "Kitchen", "kitchen")
_add_zh(HINT_KITCHEN, "廚房", "厨房", "廚", "厨")

# 5. bathroom
_add_en(HINT_BATHROOM, "BATH", "BATH RM", "BATH RM.", "BATHROOM", "TOILET", "WC", "Bath", "Toilet")
_add_zh(
    HINT_BATHROOM,
    "浴室",
    "浴廁",
    "浴厕",
    "廁所",
    "厕所",
    "洗手間",
    "洗手间",
    "衛浴",
    "卫浴",
    "衛生間",
    "卫生间",
)

# 6. storage / utility
_add_en(HINT_STORAGE, "STORE", "SRORE", "STORAGE", "UTILITY", "Utility room")
_add_zh(
    HINT_STORAGE,
    "儲物室",
    "储物室",
    "儲存室",
    "储存室",
    "儲藏室",
    "储藏室",
    "儲物間",
    "储物间",
    "雜物房",
    "杂物房",
    "雜物間",
    "杂物间",
)

# 7. corridor / foyer
_add_en(HINT_CORRIDOR, "CORRIDOR", "FOYER", "Corridor", "Foyer")
_add_zh(HINT_CORRIDOR, "玄關", "玄关", "走廊", "走道", "過道", "过道", "通道")


def _is_chinese(c: str) -> bool:
    return "\u4e00" <= c <= "\u9fff" or "\u3400" <= c <= "\u4dbf"


@dataclass
class LexiconMatch:
    hint: str
    matched_text: str
    language: str  # "zh" | "en"
    confidence_boost: float


def match_room_name_to_lexicon(ocr_name: str | None) -> LexiconMatch | None:
    """
    將 OCR 房間名與 lexicon 比對，返回 hint 與 language。
    若無命中則返回 None。
    """
    if not ocr_name or not isinstance(ocr_name, str):
        return None
    s = ocr_name.strip()
    if not s:
        return None
    # 判定預設語言（用於優先匹配）
    likely_zh = any(_is_chinese(c) for c in s)
    s_zh_norm = _normalize_zh_text(s)
    for hint, pattern, lang in _LEXICON:
        try:
            target = s_zh_norm if lang == "zh" else s
            m = re.search(pattern, target)
            if m:
                matched = m.group(0)
                resolved_lang = "zh" if lang == "zh" else "en"
                return LexiconMatch(
                    hint=hint,
                    matched_text=matched,
                    language=resolved_lang,
                    confidence_boost=0.15,  # 輕量加分
                )
        except re.error:
            continue
    return None


# OCR 常見誤讀 → 顯示用規範名稱（僅修正明顯 typo，保留原意）
_OCR_TYPO_TO_DISPLAY: dict[str, str] = {
    "BBD": "BED RM",
    "BED": "BED RM",
    "BEDROOM": "BED RM",
    "BED ROOM": "BED RM",
    "LIVINC": "LIVING & DINING",
    "LIVIIG": "LIVING & DINING",
    "LIVING DINING": "LIVING & DINING",
    "RM": "BED RM",  # Google OCR 常把 BED RM. 拆成 BED + RM
    "MASTER": "MASTER BED RM",
    "MASTER BEDROOM": "MASTER BED RM",
    "MASTER BED RM.": "MASTER BED RM",
    "SRORE": "STORE",
    "主人": "主人房",
}


def maybe_upgrade_living_to_living_dining(
    display_name: str,
    ocr_detected_labels: list[str] | None,
    area_ratio: float | None,
    semantic_size_role: str | None,
) -> str:
    """
    若 polygon 匹配為 LIVING / DINING，但 OCR 含 LIVING & DINING，
    且空間夠大 → 顯示 LIVING & DINING。
    """
    if not display_name or not ocr_detected_labels:
        return display_name
    d = display_name.strip().upper()
    if d not in ("LIVING", "DINING"):
        return display_name
    norm = [(x or "").strip().upper() for x in ocr_detected_labels]
    has_combined = "LIVING & DINING" in norm or "LIVING AND DINING" in norm
    # Chinese evidence: either explicit combined label or separated living + dining labels.
    if not has_combined:
        zh_joined = _normalize_zh_text("".join((x or "") for x in ocr_detected_labels))
        has_combined_zh = any(k in zh_joined for k in ("客飯廳", "客饭厅", "客餐廳", "客餐厅"))
        has_living_zh = any(k in zh_joined for k in ("客廳", "客厅", "起居"))
        has_dining_zh = any(k in zh_joined for k in ("飯廳", "饭厅", "餐廳", "餐厅"))
        has_combined = has_combined_zh or (has_living_zh and has_dining_zh)
    if not has_combined:
        return display_name
    large = area_ratio is not None and area_ratio >= 0.06
    big_sem = semantic_size_role in (
        "large_room_candidate",
        "medium_room_candidate",
        "open_area_candidate",
    )
    if large or big_sem:
        return "LIVING & DINING"
    return display_name


def correct_ocr_display_name(ocr_name: str | None) -> str | None:
    """
    將 OCR 常見誤讀修正為可讀的顯示名稱。
    BBD→BED RM, LIVINC/LIVIIG→LIVING & DINING。
    """
    if not ocr_name or not isinstance(ocr_name, str):
        return ocr_name
    s = ocr_name.strip().upper()
    return _OCR_TYPO_TO_DISPLAY.get(s, ocr_name)


def canonicalize_room_display_name(ocr_name: str | None) -> str | None:
    """
    Normalize room display names to project-preferred canonical labels.
    - Bedroom-like labels => BED RM
    - Master bedroom-like labels => MASTER BED RM
    - Living/Dining-like labels => LIVING & DINING
    """
    if ocr_name is None:
        return None
    corrected = correct_ocr_display_name(ocr_name) or ocr_name
    if not isinstance(corrected, str):
        return corrected
    s = corrected.strip()
    if not s:
        return s
    if re.match(r"^Room\s+\d+$", s, re.I):
        return s
    m = match_room_name_to_lexicon(s)
    if m is None:
        return s
    if m.hint == HINT_MASTER_BEDROOM:
        return "MASTER BED RM"
    if m.hint == HINT_BEDROOM:
        return "BED RM"
    if m.hint == HINT_LIVING_DINING:
        return "LIVING & DINING"
    return s


def localize_room_display_name(name: str | None, prefer_zh: bool = True) -> str | None:
    """
    Convert canonical display labels to localized output labels.
    Internal pipeline can keep English canonical labels, while API output can be Chinese.
    """
    if name is None:
        return None
    s = (name or "").strip()
    if not s or not prefer_zh:
        return s
    if re.match(r"^Room\s+\d+$", s, re.I):
        return s

    # Keep numeric suffix for multi-bedroom display, e.g. "BED RM 2" -> "睡房2".
    base = s
    suffix_num = ""
    m_num = re.match(r"^(.*?)(?:\s+(\d+))$", s, re.I)
    if m_num:
        base = (m_num.group(1) or "").strip()
        suffix_num = (m_num.group(2) or "").strip()

    base_up = base.upper()
    zh_map = {
        "MASTER BED RM": "主人房",
        "MASTER BEDROOM": "主人房",
        "BED RM": "睡房",
        "BEDROOM": "睡房",
        "LIVING & DINING": "客飯廳",
        "LIVING DINING": "客飯廳",
        "LIVING": "客廳",
        "DINING": "飯廳",
        "KIT": "廚房",
        "KITCHEN": "廚房",
        "BATH": "浴室",
        "BATH RM": "浴室",
        "BATHROOM": "浴室",
        "TOILET": "浴室",
        "WC": "浴室",
        "STORE": "儲物",
        "STORAGE": "儲物",
        "UTILITY": "儲物",
    }
    localized = zh_map.get(base_up, base)
    if suffix_num and localized and re.search(r"[\u3400-\u9fff]$", localized):
        return f"{localized}{suffix_num}"
    if suffix_num:
        return f"{localized} {suffix_num}"
    return localized


def apply_lexicon_to_semantic(
    semantic_role_confidence: float,
    lexicon_match: LexiconMatch | None,
) -> float:
    """
    若 lexicon 命中，輕量提升 semantic_role_confidence（不覆蓋幾何判斷）。
    """
    if lexicon_match is None:
        return semantic_role_confidence
    boosted = min(1.0, semantic_role_confidence + lexicon_match.confidence_boost)
    logger.debug(
        "room_name_lexicon: boost confidence %.2f -> %.2f (hint=%s matched=%s)",
        semantic_role_confidence, boosted, lexicon_match.hint, lexicon_match.matched_text[:20],
    )
    return boosted
