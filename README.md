# Akagi-costom

This repository is a customized variant of the original Akagi project.

Original author repository:
- https://github.com/shinkuan/Akagi

## English

Akagi-costom is based on the upstream Akagi project and keeps its core purpose: real-time Mahjong game analysis and helper workflow.

Main changes from the original project in this customized variant:
- Reorganized model files into `mjai_bot/models/` (including `mortal` and `mortal3p` layout migration).
- Added browser overlay integration files under `browser_overlay/`.
- Added runtime integration file `akagi/browser_overlay.py`.
- Updated parts of runtime/config flow (for example in `akagi/akagi.py`, `mjai_bot/controller.py`, and `settings/settings.json`).
- Added local debug helper `_debug_mitm.py`.

Notes:
- This repo is intended for personal/custom workflow usage.
- Please check compatibility with your own environment before running.

## 繁體中文

Akagi-costom 是以上游 Akagi 專案為基礎的客製化版本，保留原本即時麻將對局分析與輔助的核心目標。

此客製化版本相較原版的主要變更：
- 將模型檔案整理至 `mjai_bot/models/`（包含 `mortal` 與 `mortal3p` 結構調整）。
- 新增瀏覽器疊加層相關檔案於 `browser_overlay/`。
- 新增執行整合檔 `akagi/browser_overlay.py`。
- 調整部分執行流程與設定（例如 `akagi/akagi.py`、`mjai_bot/controller.py`、`settings/settings.json`）。
- 新增本地除錯工具 `_debug_mitm.py`。

注意事項：
- 本倉庫主要用於個人/客製化工作流程。
- 執行前請先確認與你的環境設定相容。
