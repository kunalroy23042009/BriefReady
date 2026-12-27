# Render deployment

Backend Web Service: root directory `backend`; build `pip install -r requirements.txt`; start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; health path `/api/health`; set `ALLOWED_ORIGINS` to the exact frontend origin.

Frontend Static Site: root directory `frontend`; build `npm install && npm run build`; publish directory `dist`; build environment `VITE_API_URL=https://YOUR-BACKEND.onrender.com`.

After deployment, set backend `ALLOWED_ORIGINS` to the exact static-site URL and test the health endpoint plus a sample request. Never put API secrets in frontend code.
