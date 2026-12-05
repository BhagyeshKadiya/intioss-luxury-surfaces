# Vercel Private Staging Deployment Guide

## Branch & Scope Separation
- **Public Production (`main`)**: Remains untouched on `VISUALIZER_ENGINE=legacy` and `VISUALIZER_STAGING_ENABLED=false`.
- **Staging Branch (`feature/intioss-website-cloud-integration`)**: Deployed to a Vercel Preview URL (never `vercel --prod`) with Vercel Deployment Protection enabled.

## Gate B Status
Online Vercel Preview + RunPod + Supabase provisioning is **BLOCKED** pending Cloud Purchase Authorization and credentials (`RUNPOD_API_KEY`, `RUNPOD_ENDPOINT_ID`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, Vercel Preview protection).
