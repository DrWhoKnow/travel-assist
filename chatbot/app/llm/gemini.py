import json
import os
import time
from google import genai
from google.genai import errors, types


def _generate_with_retry(call, retries: int = 3, backoff_seconds: float = 1.5):
    last_err = None
    for attempt in range(retries + 1):
        try:
            return call()
        except errors.ServerError as e:
            last_err = e
            if attempt < retries:
                time.sleep(backoff_seconds * (attempt + 1))
        except errors.ClientError as e:
            # 429: vượt quota requests/phút của free tier -> chờ rồi thử lại
            if e.code != 429:
                raise
            last_err = e
            if attempt < retries:
                time.sleep(8 * (attempt + 1))
    raise last_err


class GeminiLLM:
    def __init__(self, api_key: str | None = None, model: str | None = None):
        api_key = api_key or os.environ["GOOGLE_API_KEY"]
        self.model = model or os.environ.get("GEMINI_MODEL", "gemini-3.5-flash")
        self.client = genai.Client(api_key=api_key)

    def complete_json(self, system: str, user: str, json_schema: dict) -> str:
        contents = (
            f"{user}\n\n"
            "Trả về đúng JSON theo schema sau (không thêm văn bản nào khác):\n"
            f"{json.dumps(json_schema, ensure_ascii=False)}"
        )
        response = _generate_with_retry(lambda: self.client.models.generate_content(
            model=self.model,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system,
                response_mime_type="application/json",
            ),
        ))
        return response.text

    def chat(self, system: str, history: list[dict], message: str) -> str:
        contents = [
            types.Content(role=turn["role"], parts=[types.Part(text=turn["text"])])
            for turn in history
        ]
        contents.append(types.Content(role="user", parts=[types.Part(text=message)]))
        response = _generate_with_retry(lambda: self.client.models.generate_content(
            model=self.model,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system,
                temperature=0.4,
                max_output_tokens=4096,
            ),
        ))
        return response.text
