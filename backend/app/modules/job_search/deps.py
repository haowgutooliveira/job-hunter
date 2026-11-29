from typing import Iterator

import httpx

HTTP_TIMEOUT_SECONDS = 10


def get_http_client() -> Iterator[httpx.Client]:
    client = httpx.Client(timeout=HTTP_TIMEOUT_SECONDS, headers={"User-Agent": "JobHunter/0.1"})
    try:
        yield client
    finally:
        client.close()
