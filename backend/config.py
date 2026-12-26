import os

from dotenv import load_dotenv

load_dotenv()


def get_secret_token() -> str:
    token = os.getenv("SECRET_TOKEN")
    if not token:
        raise RuntimeError("SECRET_TOKEN is not configured")
    return token
