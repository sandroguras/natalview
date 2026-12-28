"""Check crawler-visible HTML for every sitemap URL after npm run build."""

from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / ".svelte-kit/output/prerendered/pages"
ORIGIN = "https://natalview.com"


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = defaultdict(list)
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "title":
            self.in_title = True
            self.tags["title"].append("")
        elif tag == "link" and attr.get("rel") == "canonical":
            self.tags["canonical"].append(attr.get("href", ""))
        elif tag == "meta":
            key = attr.get("property") or attr.get("name")
            self.tags[key].append(attr.get("content", ""))

    def handle_data(self, data):
        if self.in_title:
            self.tags["title"][-1] += data

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False


def check_page(url, source):
    head = Head()
    head.feed(source.partition("</head>")[0])

    def tag(name, limit=None, expected=None):
        values = head.tags[name]
        if len(values) != 1 or not values[0].strip():
            raise ValueError(f"{name} must appear once with a nonempty value")
        value = values[0]
        if limit and len(value) > limit:
            raise ValueError(f"{name} has {len(value)} characters, maximum {limit}")
        if expected is not None and value != expected:
            raise ValueError(f"{name} expected {expected!r}, got {value!r}")
        return value

    tag("title", 60)
    tag("description", 160)
    tag("canonical", expected=url)
    tag("og:url", expected=url)
    tag("og:site_name", expected="NatalView")
    tag("og:locale")
    tag("og:type")
    tag("og:title", 60)
    tag("og:description", 125)
    tag("og:image:width", expected="1200")
    tag("og:image:height", expected="630")
    tag("og:image:alt")
    image = tag("og:image")
    if not image.startswith(ORIGIN + "/") or not (ROOT / "static" / urlsplit(image).path.lstrip("/")).is_file():
        raise ValueError(f"missing or noncanonical image {image}")
    tag("twitter:card", expected="summary_large_image")
    path = urlsplit(url).path
    if path.endswith("/blog/"):
        locale = path.removesuffix("blog/").strip("/") or "en"
        tag("og:image", expected=f"{ORIGIN}/brand/og/guides-{locale}.jpg")
    if "/blog/" in path:
        for field in ("title", "description", "image", "image:alt"):
            tag("twitter:" + field, expected=tag("og:" + field))


def main():
    urls = [loc.text for loc in ElementTree.parse(PAGES / "sitemap.xml").findall(".//{*}loc")]
    if not urls or len(urls) != len(set(urls)):
        raise SystemExit("Empty sitemap or duplicate URLs")
    failures = []
    for url in urls:
        try:
            path = urlsplit(url).path.lstrip("/")
            check_page(url, (PAGES / path / "index.html").read_text(encoding="utf-8"))
        except (ValueError, OSError) as error:
            failures.append(f"{url}  {error}")
    if failures:
        raise SystemExit("\n".join(failures))
    print(f"Verified search and Open Graph metadata on {len(urls)} pages")


if __name__ == "__main__":
    main()
