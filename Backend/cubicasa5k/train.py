#!/usr/bin/env python3
"""Train room segmentation model on Cubicasa5K. Run from backend/: python -m cubicasa5k.train"""
from __future__ import annotations

import argparse
import time
from pathlib import Path

import numpy as np

try:
    import torch
    import torch.nn as nn
    import torch.nn.functional as F
    from torch.utils.data import DataLoader
except ImportError as e:
    raise ImportError(
        "Training requires torch. Install with: poetry add torch"
    ) from e

from cubicasa5k.dataset import Cubicasa5KRoomDataset
from cubicasa5k.model import SimpleUNet
from cubicasa5k.parser import discover_room_classes


def main() -> None:
    parser = argparse.ArgumentParser(description="Train room segmentation on Cubicasa5K")
    parser.add_argument(
        "--data-dir",
        type=str,
        default="cubicasa5k/cubicasa5k",
        help="Path to cubicasa5k root (contains train.txt, high_quality_architectural/, etc.)",
    )
    parser.add_argument("--epochs", type=int, default=20)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--lr", type=float, default=1e-3)
    parser.add_argument("--size", type=int, default=256, help="Input resize (size x size)")
    parser.add_argument(
        "--num-classes",
        type=int,
        default=0,
        help="Override num classes (0=auto from discovered room types with names)",
    )
    parser.add_argument("--save", type=str, default="cubicasa5k/checkpoints", help="Checkpoint dir")
    parser.add_argument(
        "--max-samples",
        type=int,
        default=100,
        help="Max samples per split (default 100). 0=不限制",
    )
    parser.add_argument("--device", type=str, default="cuda" if torch.cuda.is_available() else "cpu")
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    save_dir = Path(args.save)
    save_dir.mkdir(parents=True, exist_ok=True)

    # 動態發現 class：有名稱類型從 2 開始；無名稱用 class 1
    train_ds = Cubicasa5KRoomDataset(
        base_dir=data_dir,
        split_file="train.txt",
        image_key="F1_original",
        target_size=(args.size, args.size),
        augment=True,
        space_to_class=None,
        max_samples=args.max_samples if args.max_samples > 0 else None,
    )
    space_to_class = train_ds.space_to_class
    class_names = train_ds.class_names
    num_classes = args.num_classes if args.num_classes > 0 else len(class_names)
    print(f"Discovered classes ({num_classes}): {class_names}")

    val_ds = Cubicasa5KRoomDataset(
        base_dir=data_dir,
        split_file="val.txt",
        image_key="F1_original",
        target_size=(args.size, args.size),
        augment=False,
        space_to_class=space_to_class,
        max_samples=args.max_samples if args.max_samples > 0 else None,
    )

    train_loader = DataLoader(
        train_ds,
        batch_size=args.batch_size,
        shuffle=True,
        num_workers=0,  # 0 for Windows compatibility
        pin_memory=args.device == "cuda",
    )
    val_loader = DataLoader(
        val_ds,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=0,
    )

    # Logs: 裝置、數據量、參數
    device_name = "GPU"
    if args.device == "cuda" and torch.cuda.is_available():
        device_name = torch.cuda.get_device_name(0) or "CUDA"
    else:
        device_name = "CPU"
    print(f"\n=== 訓練配置 ===")
    print(f"  裝置: {args.device} ({device_name})")
    print(f"  訓練樣本: {len(train_ds)}  |  驗證樣本: {len(val_ds)}")
    print(f"  batch_size: {args.batch_size}  |  batches/epoch: {len(train_loader)}")
    print(f"  輸入尺寸: {args.size}x{args.size}  |  epochs: {args.epochs}")
    print(f"  Checkpoint: {save_dir}")
    print(f"================\n")

    model = SimpleUNet(in_channels=3, num_classes=num_classes)
    model = model.to(args.device)
    opt = torch.optim.Adam(model.parameters(), lr=args.lr)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=args.epochs)

    best_iou = 0.0
    last_ep = -1
    try:
        for ep in range(args.epochs):
            last_ep = ep
            t0 = time.perf_counter()
            model.train()
            train_loss = 0.0
            for bi, (imgs, masks) in enumerate(train_loader):
                imgs = imgs.permute(0, 3, 1, 2).float().to(args.device)
                masks = masks.long().to(args.device)
                logits = model(imgs)
                loss = F.cross_entropy(logits, masks, ignore_index=255)
                opt.zero_grad()
                loss.backward()
                opt.step()
                train_loss += loss.item()

            sched.step()
            train_loss /= len(train_loader) if train_loader else 1.0
            train_sec = time.perf_counter() - t0

            # Validation IoU
            model.eval()
            ious = []
            with torch.no_grad():
                for imgs, masks in val_loader:
                    imgs = imgs.permute(0, 3, 1, 2).float().to(args.device)
                    masks = masks.long().to(args.device)
                    logits = model(imgs)
                    pred = logits.argmax(dim=1).cpu().numpy()
                    masks_np = masks.cpu().numpy()
                    for c in range(1, num_classes):
                        gt = masks_np == c
                        pr = pred == c
                        inter = (gt & pr).sum()
                        union = (gt | pr).sum()
                        if union > 0:
                            ious.append(inter / union)
            mean_iou = np.mean(ious) if ious else 0.0
            val_sec = time.perf_counter() - t0 - train_sec

            print(f"Epoch {ep+1}/{args.epochs}  Loss={train_loss:.4f}  mIoU={mean_iou:.4f}  |  train: {train_sec:.1f}s  val: {val_sec:.1f}s")

            if mean_iou > best_iou:
                best_iou = mean_iou
                torch.save(
                    {
                        "epoch": ep,
                        "model": model.state_dict(),
                        "iou": best_iou,
                        "num_classes": num_classes,
                        "class_names": class_names,
                        "space_to_class": space_to_class,
                    },
                    save_dir / "best.pt",
                )
                print(f"  Saved best (mIoU={best_iou:.4f})")

    except KeyboardInterrupt:
        print("\n[Ctrl+C] 停止訓練，保存 checkpoint...")
        torch.save(
            {
                "epoch": last_ep,
                "model": model.state_dict(),
                "iou": best_iou,
                "num_classes": num_classes,
                "class_names": class_names,
                "space_to_class": space_to_class,
            },
            save_dir / "last.pt",
        )
        print(f"已保存 last.pt (epoch {last_ep + 1})，Best mIoU: {best_iou:.4f}")

    print(f"Training done. Best mIoU: {best_iou:.4f}")


if __name__ == "__main__":
    main()
