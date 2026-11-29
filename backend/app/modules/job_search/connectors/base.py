from typing import Any

import httpx


class ConnectorError(Exception):
    """Falha ao consultar uma fonte. `kind` é estável; `message` é pt-BR para a UI."""

    def __init__(self, kind: str, message: str):
        super().__init__(message)
        self.kind = kind
        self.message = message


def get_json(client: httpx.Client, url: str, params: dict = None) -> Any:
    try:
        response = client.get(url, params=params)
    except httpx.TimeoutException:
        raise ConnectorError("TIMEOUT", "A fonte demorou demais para responder.")
    except httpx.HTTPError:
        raise ConnectorError("UNAVAILABLE", "Não foi possível conectar à fonte.")
    if response.status_code == 404:
        raise ConnectorError("NOT_FOUND", "Board não encontrado. Confira o token da empresa.")
    if response.status_code == 429:
        raise ConnectorError("RATE_LIMITED", "Limite de requisições da fonte atingido. Tente novamente mais tarde.")
    if response.status_code >= 400:
        raise ConnectorError("UNAVAILABLE", "A fonte está indisponível no momento.")
    try:
        return response.json()
    except ValueError:
        raise ConnectorError("INVALID_RESPONSE", "Resposta inesperada da fonte.")
