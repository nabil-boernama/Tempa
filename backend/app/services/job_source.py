import socket
import ssl
import time
from html.parser import HTMLParser
from http.client import HTTPException as HTTPClientError
from http.client import HTTPSConnection
from ipaddress import ip_address
from urllib.parse import urlsplit

from fastapi import HTTPException
from pydantic import HttpUrl

max_source_bytes = 512 * 1024
max_source_text = 15_000


class PageText(HTMLParser):
    ignored = {"head", "script", "style", "svg", "noscript"}

    def __init__(self) -> None:
        super().__init__()
        self.hidden: list[str] = []
        self.fragments: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in self.ignored:
            self.hidden.append(tag)

    def handle_endtag(self, tag: str) -> None:
        if self.hidden and self.hidden[-1] == tag:
            self.hidden.pop()

    def handle_data(self, data: str) -> None:
        if not self.hidden:
            self.fragments.append(data)


def fetch_job_text(source: HttpUrl) -> str:
    url = urlsplit(str(source))
    host = url.hostname
    if url.scheme != "https" or not host or url.port not in (None, 443) or url.username is not None:
        raise HTTPException(422, "Tautan harus berupa HTTPS publik tanpa kredensial.")
    limit = time.monotonic() + 10
    connection = HTTPSConnection(host, timeout=5)
    try:
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        if not addresses or any(
            not ip_address(a[4][0]).is_global or ip_address(a[4][0]).is_multicast for a in addresses
        ):
            raise HTTPException(422, "Tautan tidak mengarah ke alamat publik.")
        family, kind, protocol, _, address = addresses[0]
        # Use the address already checked above. TLS still verifies the original hostname.
        with socket.socket(family, kind, protocol) as raw:
            raw.settimeout(5)
            raw.connect(address)
            with ssl.create_default_context().wrap_socket(raw, server_hostname=host) as secured:
                connection.sock = secured
                target = url.path or "/"
                if url.query:
                    target += "?" + url.query
                connection.request(
                    "GET",
                    target,
                    headers={"Accept-Encoding": "identity", "User-Agent": "Tempa/1.0"},
                )
                response = connection.getresponse()
                mime = response.headers.get_content_type()
                if not 200 <= response.status < 300 or mime not in ("text/html", "text/plain"):
                    raise HTTPException(
                        422, "Halaman tidak bisa dibaca. Tempel deskripsi lowongan."
                    )
                if response.headers.get("Content-Encoding", "identity").lower() != "identity":
                    raise HTTPException(422, "Format halaman tidak didukung. Tempel deskripsi.")
                body = bytearray()
                while time.monotonic() < limit:
                    chunk = response.read1(16384)
                    if not chunk:
                        break
                    body.extend(chunk)
                    if len(body) > max_source_bytes:
                        raise HTTPException(
                            422, "Halaman terlalu besar. Tempel deskripsi lowongan."
                        )
                else:
                    raise TimeoutError
                charset = response.headers.get_content_charset() or "utf-8"
                text = body.decode(charset, errors="replace")
    except (OSError, HTTPClientError, LookupError, ValueError) as exc:
        raise HTTPException(422, "Tautan tidak bisa diakses. Tempel deskripsi lowongan.") from exc
    finally:
        connection.close()
    if mime == "text/html":
        parser = PageText()
        parser.feed(text)
        parser.close()
        text = " ".join(parser.fragments)
    text = " ".join(text.split())[:max_source_text]
    if len(text) < 25:
        raise HTTPException(422, "Halaman tidak berisi deskripsi yang dapat dibaca.")
    return text
