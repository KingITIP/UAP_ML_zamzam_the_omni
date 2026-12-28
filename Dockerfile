FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY FE/backend/requirements.txt /app/requirements.txt
RUN python -m pip install --no-cache-dir -r /app/requirements.txt

COPY FE/backend /app/FE/backend
COPY models /app/models

EXPOSE 7860

CMD ["uvicorn", "app.main:app", "--app-dir", "/app/FE/backend", "--host", "0.0.0.0", "--port", "7860"]
