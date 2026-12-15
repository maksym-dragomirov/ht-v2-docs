"""Minimal Atlassian Cloud REST transport, isolated from the model provider."""
import base64
import json
import os
import re
from urllib.request import build_opener, HTTPRedirectHandler, Request

from dispatch import require


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("Unexpected Atlassian redirect")


class Cloud:
    def __init__(self, host):
        require(re.fullmatch(r"[a-z0-9][a-z0-9-]*\.atlassian\.net", host), "Use a Jira Cloud hostname")
        self.base = "https://" + host

    def request(self, path, data=None):
        auth = os.environ["ATLASSIAN_EMAIL"] + ":" + os.environ["ATLASSIAN_API_TOKEN"]
        headers = {"Authorization": "Basic " + base64.b64encode(auth.encode()).decode(),
                   "Accept": "application/json", "Content-Type": "application/json"}
        request = Request(self.base + path, headers=headers,
                          data=None if data is None else json.dumps(data).encode())
        with build_opener(NoRedirect()).open(request, timeout=30) as response:
            return json.load(response)
