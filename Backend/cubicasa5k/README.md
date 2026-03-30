# Cubicasa5K 房間分割訓練

基於 Cubicasa5K 數據集訓練房間語義分割模型（U-Net），用於平面圖房間識別。

## 數據結構

```
cubicasa5k/
├── train.txt          # 訓練集路徑
├── val.txt            # 驗證集路徑
├── test.txt           # 測試集路徑
├── high_quality_architectural/
│   └── <id>/
│       ├── F1_original.png   # 一樓平面圖
│       ├── F1_scaled.png
│       └── model.svg        # 房間 polygon 標注
└── colorful/
    └── ...
```

## 安裝訓練依賴

```bash
cd backend
poetry add torch
# 或使用 train 組: poetry install --with train
```

## 訓練

```bash
cd backend
python -m cubicasa5k.train --data-dir cubicasa5k/cubicasa5k
```

### 參數

| 參數 | 默認 | 說明 |
|------|------|------|
| `--data-dir` | cubicasa5k/cubicasa5k | 數據根目錄 |
| `--epochs` | 20 | 訓練輪數 |
| `--batch-size` | 8 | 批次大小 |
| `--lr` | 1e-3 | 學習率 |
| `--size` | 256 | 輸入尺寸 (size×size) |
| `--num-classes` | 8 | 類別數（含背景 0）|
| `--save` | cubicasa5k/checkpoints | checkpoint 目錄 |

## 類別映射

| ID | 類型 |
|----|------|
| 0 | 背景 / Undefined |
| 1 | Kitchen |
| 2 | Bath |
| 3 | Bedroom |
| 4 | LivingRoom |
| 5 | Outdoor |
| 6 | Utility / Laundry |
| 7 | Closet |

## 輸出

- `cubicasa5k/checkpoints/best.pt`：最佳 mIoU 模型
- 訓練日誌：每輪 Loss 與 mIoU
