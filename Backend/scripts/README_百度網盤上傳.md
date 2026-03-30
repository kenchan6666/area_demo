# 百度網盤上傳說明

將 `backend_server_bundle.zip` 上傳至百度網盤，供國內伺服器下載。

## 方式一：網頁手動上傳（最簡單）

1. 打開 [pan.baidu.com](https://pan.baidu.com)
2. 登入後，上傳 `backend/backend_server_bundle.zip`
3. 在伺服器用瀏覽器或 `wget`/`curl`（需 cookie）從分享連結下載

## 方式二：bypy（命令列上傳）

```bash
# 安裝
pip install bypy

# 首次使用需授權（會打開瀏覽器）
bypy info

# 上傳
bypy upload backend_server_bundle.zip
```

上傳後檔案在網盤的 `我的應用數據/bypy/` 目錄下。

## 方式三：百度網盤開放平台 API

1. 前往 [百度智能雲 - 網盤 API](https://cloud.baidu.com/doc/BOS/s/Ck1rk6nix)
2. 創建應用，取得 **App Key**、**Secret Key**
3. 使用 REST API 或 Python SDK 上傳

API 文檔：https://pan.baidu.com/union/doc/

---

## 打包與上傳完整流程

```powershell
# 1. 打包（在 backend 目錄）
cd backend
poetry run python scripts/bundle_for_server.py

# 若伺服器已有數據集，可排除以減小體積：
poetry run python scripts/bundle_for_server.py --no-data

# 2. 上傳 backend_server_bundle.zip 到百度網盤（任選上述方式之一）

# 3. 在伺服器：下載 → 解壓 → 離線安裝
# unzip backend_server_bundle.zip -d server_workspace
# cd server_workspace/_bundle_output
# chmod +x install_offline.sh
# ./install_offline.sh
```
