import random
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn.functional as F

from sam2.build_sam import build_sam2
from sam2.sam2_image_predictor import SAM2ImagePredictor

DATA_DIR = Path("/root/autodl-tmp/cubicasa5k_processed")
MODEL_CFG = "configs/sam2.1/sam2.1_hiera_b+.yaml"
BASE_CKPT = "/root/autodl-tmp/sam2/checkpoints/sam2.1_hiera_base_plus.pt"
FINETUNED_CKPT = "/root/autodl-tmp/sam2_models/floorplan_direct/best.pt"

OUT_DIR = Path("/root/autodl-tmp/sam2_test_outputs")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def mask_to_box(mask: np.ndarray):
    ys, xs = np.where(mask > 0)
    h, w = mask.shape
    if len(xs) == 0 or len(ys) == 0:
        return np.array([0, 0, w - 1, h - 1], dtype=np.float32)
    return np.array([xs.min(), ys.min(), xs.max(), ys.max()], dtype=np.float32)


def load_finetuned_model():
    model = build_sam2(MODEL_CFG, BASE_CKPT, device="cuda", mode="eval")
    ckpt = torch.load(FINETUNED_CKPT, map_location="cpu")
    model.load_state_dict(ckpt["model"], strict=True)
    predictor = SAM2ImagePredictor(model)
    return model, predictor


@torch.no_grad()
def predict_mask_direct(model, predictor_helper, image_rgb: np.ndarray, box_xyxy: np.ndarray):
    device = "cuda"

    # image encoder
    img_batch = predictor_helper._transforms.forward_batch([image_rgb]).to(device)
    backbone_out = model.forward_image(img_batch)
    _, vision_feats, _, _ = model._prepare_backbone_features(backbone_out)

    if model.directly_add_no_mem_embed:
        vision_feats[-1] = vision_feats[-1] + model.no_mem_embed

    feats = [
        feat.permute(1, 2, 0).view(1, -1, *feat_size)
        for feat, feat_size in zip(vision_feats[::-1], predictor_helper._bb_feat_sizes[::-1])
    ][::-1]

    image_embed = feats[-1]
    high_res_feats = feats[:-1]

    # box -> prompt
    box = torch.tensor(box_xyxy, dtype=torch.float32, device=device).view(1, 2, 2)
    box_labels = torch.tensor([[2, 3]], dtype=torch.int64, device=device)

    sparse_embeddings, dense_embeddings = model.sam_prompt_encoder(
        points=(box, box_labels),
        boxes=None,
        masks=None,
    )

    low_res_masks, iou_predictions, _, _ = model.sam_mask_decoder(
        image_embeddings=image_embed,
        image_pe=model.sam_prompt_encoder.get_dense_pe(),
        sparse_prompt_embeddings=sparse_embeddings,
        dense_prompt_embeddings=dense_embeddings,
        multimask_output=False,
        repeat_image=False,
        high_res_features=high_res_feats,
    )

    logits = low_res_masks
    logits = F.interpolate(
        logits,
        size=image_rgb.shape[:2],
        mode="bilinear",
        align_corners=False,
    )

    prob = torch.sigmoid(logits)[0, 0].cpu().numpy()
    pred_mask = (prob > 0.5).astype(np.uint8)
    return pred_mask, prob


def overlay_mask(image_rgb: np.ndarray, mask: np.ndarray, color=(0, 255, 0), alpha=0.4):
    overlay = image_rgb.copy()
    color_arr = np.zeros_like(image_rgb)
    color_arr[..., 0] = color[0]
    color_arr[..., 1] = color[1]
    color_arr[..., 2] = color[2]
    overlay[mask > 0] = (
        alpha * color_arr[mask > 0] + (1 - alpha) * overlay[mask > 0]
    ).astype(np.uint8)
    return overlay


def iou_score(pred: np.ndarray, gt: np.ndarray, eps=1e-6):
    pred = pred.astype(bool)
    gt = gt.astype(bool)
    inter = np.logical_and(pred, gt).sum()
    union = np.logical_or(pred, gt).sum()
    return (inter + eps) / (union + eps)


def main():
    _, predictor = load_finetuned_model()
    model = predictor.model

    img_dir = DATA_DIR / "images" / "val"
    mask_dir = DATA_DIR / "masks" / "val"

    files = sorted(img_dir.glob("*.png"))
    random.seed(42)
    chosen = random.sample(files, min(20, len(files)))

    scores = []

    for idx, img_path in enumerate(chosen, 1):
        mask_path = mask_dir / img_path.name

        image_bgr = cv2.imread(str(img_path))
        gt_mask = cv2.imread(str(mask_path), cv2.IMREAD_GRAYSCALE)

        if image_bgr is None or gt_mask is None:
            continue

        image_rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        gt_mask = (gt_mask > 0).astype(np.uint8)

        box = mask_to_box(gt_mask)
        pred_mask, prob = predict_mask_direct(model, predictor, image_rgb, box)

        iou = iou_score(pred_mask, gt_mask)
        scores.append((img_path.name, iou))

        pred_overlay = overlay_mask(image_rgb, pred_mask, color=(0, 255, 0), alpha=0.45)
        gt_overlay = overlay_mask(image_rgb, gt_mask, color=(255, 0, 0), alpha=0.35)

        canvas = np.concatenate(
            [
                image_rgb,
                cv2.cvtColor((gt_mask * 255), cv2.COLOR_GRAY2RGB),
                cv2.cvtColor((pred_mask * 255), cv2.COLOR_GRAY2RGB),
                gt_overlay,
                pred_overlay,
            ],
            axis=1,
        )

        canvas_bgr = cv2.cvtColor(canvas, cv2.COLOR_RGB2BGR)
        cv2.putText(
            canvas_bgr,
            f"{img_path.name} | IoU={iou:.4f}",
            (20, 35),
            cv2.FONT_HERSHEY_SIMPLEX,
            1.0,
            (0, 255, 255),
            2,
        )

        out_path = OUT_DIR / f"{idx:02d}_{img_path.stem}_viz.jpg"
        cv2.imwrite(str(out_path), canvas_bgr)
        print(f"[{idx:02d}] saved: {out_path} | IoU={iou:.4f}")

    if scores:
        mean_iou = sum(x[1] for x in scores) / len(scores)
        print(f"\nMean IoU on {len(scores)} samples: {mean_iou:.4f}")

        report_path = OUT_DIR / "report.txt"
        with open(report_path, "w", encoding="utf-8") as f:
            for name, iou in scores:
                f.write(f"{name}\t{iou:.6f}\n")
            f.write(f"\nMeanIoU\t{mean_iou:.6f}\n")
        print(f"report saved: {report_path}")


if __name__ == "__main__":
    main()
