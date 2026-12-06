# RunPod Serverless GPU Deployment Guide

## Artifacts Created
- `services/computer-vision/runpod_handler.py`: RunPod Serverless entrypoint supporting `operation="analyze_space"` and `operation="render_stone"`.
- `services/computer-vision/Dockerfile.gpu`: NVIDIA CUDA 12.1 + cuDNN 8 + Python 3.11 + PyTorch 2.5.1+cu121 worker image with `CV_ENVIRONMENT=production` and `CV_DEVICE=cuda`.
- `services/computer-vision/requirements-gpu.txt`: CUDA-enabled PyTorch, Transformers, OpenCV headless, RunPod SDK, and Supabase client.
- `services/computer-vision/MODEL_MANIFEST.json`: Pins `IDEA-Research/grounding-dino-base`, `facebook/sam2.1-hiera-base-plus`, and `depth-anything/Depth-Anything-V2-Small-hf`.

## Build & Deploy Steps (Requires Cloud Authorization)
1. Pre-populate `/app/.hf_cache` or mount a RunPod Network Volume with the models in `MODEL_MANIFEST.json`.
2. Build and push `Dockerfile.gpu` to your container registry.
3. Create a RunPod Serverless endpoint (recommended: RTX 4090 / A10G 24 GB VRAM) and set `RUNPOD_API_KEY` and `RUNPOD_ENDPOINT_ID` in Vercel Preview environment variables.
