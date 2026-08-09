FROM python:3.9-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
# Add new dependencies needed for cloud & AI
RUN pip install --no-cache-dir -r requirements.txt uvicorn[standard] google-generativeai

# Copy source code
COPY . .

# Expose port (Cloud Run defaults to 8080)
EXPOSE 8080

# Command to run the application
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
