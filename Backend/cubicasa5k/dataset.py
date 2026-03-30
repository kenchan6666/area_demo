"""PyTorch Dataset for Cubicasa5K room segmentation training."""
from __future__ import annotations

from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image

from cubicasa5k.parser import discover_room_classes, parse_rooms_from_svg, rooms_to_mask


class Cubicasa5KRoomDataset:
    """
    Dataset that loads image + mask from Cubicasa5K.
    Uses train.txt / val.txt / test.txt for split.
    """

    def __init__(
        self,
        base_dir: str | Path,
        split_file: str = "train.txt",
        image_key: str = "F1_original",
        target_size: tuple[int, int] = (256, 256),
        augment: bool = False,
        space_to_class: dict[str, int] | None = None,
        max_samples: int | None = None,
    ):
        self.base_dir = Path(base_dir)
        self.image_key = image_key  # F1_original or F1_scaled
        self.target_size = target_size
        self.augment = augment

        split_path = self.base_dir / split_file
        if not split_path.exists():
            raise FileNotFoundError(f"Split file not found: {split_path}")

        self.samples: list[tuple[Path, Path]] = []
        for line in split_path.read_text().splitlines():
            line = line.strip()
            if not line:
                continue
            # Lines like "/high_quality_architectural/6044/"
            rel = line.lstrip("/")
            folder = self.base_dir / rel
            img_path = folder / f"{image_key}.png"
            svg_path = folder / "model.svg"
            if img_path.exists() and svg_path.exists():
                self.samples.append((img_path, svg_path))
                if max_samples is not None and len(self.samples) >= max_samples:
                    break

        # 動態發現 class：有名稱類型從 2 開始；無名稱用 class 1 訓練邊界
        if space_to_class is None:
            self.space_to_class, self.class_names = discover_room_classes(
                [str(s[1]) for s in self.samples]
            )
        else:
            self.space_to_class = space_to_class
            ordered = [k for k, _ in sorted(space_to_class.items(), key=lambda x: x[1])]
            self.class_names = ["background", "Unnamed"] + ordered

    def __len__(self) -> int:
        return len(self.samples)

    def _augment(self, img: np.ndarray, mask: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        """Simple augmentation: flip, no heavy deps."""
        if np.random.rand() > 0.5:
            img = np.fliplr(img).copy()
            mask = np.fliplr(mask).copy()
        if np.random.rand() > 0.5:
            img = np.flipud(img).copy()
            mask = np.flipud(mask).copy()
        return img, mask

    def __getitem__(self, idx: int) -> tuple[np.ndarray, np.ndarray]:
        img_path, svg_path = self.samples[idx]
        try:
            pil_img = Image.open(str(img_path))
            if pil_img.mode != "RGB":
                pil_img = pil_img.convert("RGB")
            img = np.array(pil_img)
        except Exception:
            img = np.zeros((*self.target_size, 3), dtype=np.uint8)

        rooms, svg_w, svg_h = parse_rooms_from_svg(svg_path)
        h, w = img.shape[:2]
        mask = rooms_to_mask(rooms, h, w, svg_w, svg_h, self.space_to_class)

        # Resize to target
        img = cv2.resize(img, (self.target_size[1], self.target_size[0]), interpolation=cv2.INTER_LINEAR)
        mask = cv2.resize(
            mask,
            (self.target_size[1], self.target_size[0]),
            interpolation=cv2.INTER_NEAREST,
        )

        if self.augment:
            img, mask = self._augment(img, mask)

        return img.astype(np.float32) / 255.0, mask.astype(np.int64)
