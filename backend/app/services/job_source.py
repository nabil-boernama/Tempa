import re
import socket
import ssl
import time
from html.parser import HTMLParser
from http.client import HTTPException as HTTPClientError
from http.client import HTTPSConnection
from io import BytesIO
from ipaddress import ip_address
from urllib.parse import urlsplit

from fastapi import HTTPException
from pydantic import HttpUrl
from pypdf import PdfReader
from pypdf.errors import PyPdfError

max_source_bytes = 512 * 1024
# Pengumuman lowongan instansi sering berupa PDF beberapa MB (mis. tautan katalog .go.id).
max_pdf_bytes = 8 * 1024 * 1024
max_pdf_pages = 60
max_source_text = 15_000
readable_types = ("text/html", "text/plain", "application/pdf", "application/octet-stream")

Address = tuple[int, int, int, str, tuple]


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


def public_address(addresses: list[Address]) -> Address:
    """Alamat publik pertama hasil DNS.

    Sebagian domain (mis. beberapa .go.id) mengiklankan alamat IPv6 internal di samping IPv4 publik.
    Alamat non-publik dilewati; koneksi hanya dibuat ke alamat publik yang sudah diperiksa ini,
    jadi permintaan tetap tidak bisa diarahkan ke jaringan internal.
    """
    for address in addresses:
        ip = ip_address(address[4][0])
        if ip.is_global and not ip.is_multicast:
            return address
    raise HTTPException(422, "Tautan tidak mengarah ke alamat publik.")


def pdf_text(data: bytes, start_page: int = 1) -> str:
    """Teks PDF mulai dari halaman start_page (penanda #page=N pada tautan)."""
    if not data.startswith(b"%PDF-"):
        raise HTTPException(422, "Halaman tidak bisa dibaca. Tempel deskripsi lowongan.")
    try:
        document = PdfReader(BytesIO(data))
        if document.is_encrypted:
            raise HTTPException(422, "PDF lowongan dikunci. Tempel deskripsi lowongan.")
        pages = document.pages
        first = start_page - 1 if 0 < start_page <= len(pages) else 0
        parts: list[str] = []
        length = 0
        for page in list(pages)[first : first + max_pdf_pages]:
            part = page.extract_text() or ""
            parts.append(part)
            length += len(part)
            if length >= max_source_text:
                break
    except (PyPdfError, ValueError, IndexError, TypeError, KeyError, RecursionError) as exc:
        raise HTTPException(422, "PDF lowongan tidak dapat dibaca. Tempel deskripsi.") from exc
    return "\n".join(parts)


def source_text(mime: str, body: bytes, charset: str, fragment: str = "") -> str:
    """Teks bersih dari isi tautan (HTML, teks biasa, atau PDF), dipotong max_source_text."""
    if mime == "application/pdf" or body.startswith(b"%PDF-"):
        match = re.search(r"(?:^|&)page=(\d+)", fragment)
        text = pdf_text(body, int(match.group(1)) if match else 1)
    elif mime in ("text/html", "text/plain"):
        text = body.decode(charset, errors="replace")
        if mime == "text/html":
            parser = PageText()
            parser.feed(text)
            parser.close()
            text = " ".join(parser.fragments)
    else:
        raise HTTPException(422, "Halaman tidak bisa dibaca. Tempel deskripsi lowongan.")
    text = " ".join(text.split())[:max_source_text]
    if len(text) < 25:
        raise HTTPException(422, "Halaman tidak berisi deskripsi yang dapat dibaca.")
    return text


def fetch_job_text(source: HttpUrl) -> str:
    url = urlsplit(str(source))
    host = url.hostname
    if url.scheme != "https" or not host or url.port not in (None, 443) or url.username is not None:
        raise HTTPException(422, "Tautan harus berupa HTTPS publik tanpa kredensial.")
    limit = time.monotonic() + 10
    connection = HTTPSConnection(host, timeout=5)
    try:
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        family, kind, protocol, _, address = public_address(addresses)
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
                if not 200 <= response.status < 300 or mime not in readable_types:
                    raise HTTPException(
                        422, "Halaman tidak bisa dibaca. Tempel deskripsi lowongan."
                    )
                if response.headers.get("Content-Encoding", "identity").lower() != "identity":
                    raise HTTPException(422, "Format halaman tidak didukung. Tempel deskripsi.")
                size_limit = max_source_bytes if mime.startswith("text/") else max_pdf_bytes
                limit = time.monotonic() + (10 if mime.startswith("text/") else 20)
                body = bytearray()
                while time.monotonic() < limit:
                    chunk = response.read1(16384)
                    if not chunk:
                        break
                    body.extend(chunk)
                    if len(body) > size_limit:
                        raise HTTPException(
                            422, "Halaman terlalu besar. Tempel deskripsi lowongan."
                        )
                else:
                    raise TimeoutError
                charset = response.headers.get_content_charset() or "utf-8"
    except (OSError, HTTPClientError, LookupError, ValueError) as exc:
        raise HTTPException(422, "Tautan tidak bisa diakses. Tempel deskripsi lowongan.") from exc
    finally:
        connection.close()
    return source_text(mime, bytes(body), charset, url.fragment)
