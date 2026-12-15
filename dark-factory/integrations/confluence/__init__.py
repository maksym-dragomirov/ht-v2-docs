from html.parser import HTMLParser
import re

from dispatch import require


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, text):
        self.parts.append(text)

    def handle_endtag(self, name):
        if name in {"p", "li", "tr", "h1", "h2", "h3", "td", "th", "br"}:
            self.parts.append("\n")


def fetch(cloud, page_id, dest):
    require(re.fullmatch("[0-9]+", page_id), "Invalid page ID")
    page = cloud.request("/wiki/api/v2/pages/" + page_id + "?body-format=storage")
    require(str(page["id"]) == page_id and page["status"] == "current", "Unexpected page or version")
    parser = Text()
    parser.feed(page["body"]["storage"]["value"])
    parser.close()
    text = "".join(parser.parts).strip()
    require(text, "No readable page content")
    with dest.open("x", encoding="utf-8") as file:
        file.write(f"# {page['title']}\n\nPage {page_id} · version {page['version']['number']}\n\n{text}\n")
