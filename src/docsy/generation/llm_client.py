import time

from google import genai
from google.genai import types

from ..config import GEMINI_API_KEY, GEMINI_MODEL


class LLMClient:
    """Thin wrapper so the provider can be swapped later."""

    def __init__(self, model: str = GEMINI_MODEL) -> None:
        self.model = model
        self._client = None

    @property
    def client(self):
        if self._client is None:
            if not GEMINI_API_KEY:
                raise RuntimeError("GEMINI_API_KEY missing. Add it to your .env file.")
            self._client = genai.Client(api_key=GEMINI_API_KEY)
        return self._client

    def generate(self, system: str, prompt: str, retries: int = 4) -> str:
        config = types.GenerateContentConfig(system_instruction=system, temperature=0.1)
        for attempt in range(retries):
            try:
                resp = self.client.models.generate_content(
                    model=self.model, contents=prompt, config=config
                )
                return (resp.text or "").strip()
            except Exception as e:  # 503 / 429 are transient
                msg = str(e)
                transient = "503" in msg or "429" in msg or "UNAVAILABLE" in msg
                if not transient or attempt == retries - 1:
                    raise
                time.sleep(2 ** (attempt + 1))  # 2s, 4s, 8s
        return ""