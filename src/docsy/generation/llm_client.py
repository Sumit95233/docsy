from google import genai
from google.genai import types

from ..config import GEMINI_API_KEY, GEMINI_MODEL


class LLMClient:
    """Thin wrapper so the provider can be swapped later."""

    def __init__(self, model: str = GEMINI_MODEL) -> None:
        if not GEMINI_API_KEY:
            raise RuntimeError("GEMINI_API_KEY missing. Add it to your .env file.")
        self.client = genai.Client(api_key=GEMINI_API_KEY)
        self.model = model

    def generate(self, system: str, prompt: str) -> str:
        resp = self.client.models.generate_content(
            model=self.model,
            contents=prompt,
            config=types.GenerateContentConfig(system_instruction=system, temperature=0.1),
        )
        return (resp.text or "").strip()