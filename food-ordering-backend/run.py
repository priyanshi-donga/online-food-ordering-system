"""
Surat Rasoi — FastAPI Backend Entry Point
Run with: python run.py
"""
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "src.main:app",
        host="127.0.0.1",
        port=8002,
        reload=False,
    )

