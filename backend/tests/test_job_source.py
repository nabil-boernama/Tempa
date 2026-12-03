"""Pengambilan teks lowongan dari tautan: alamat publik, HTML, dan PDF (termasuk #page=N)."""

import socket

import pytest
from fastapi import HTTPException

from app.services.job_source import public_address, source_text


def make_pdf(pages: list[str]) -> bytes:
    """PDF minimal dengan satu baris teks per halaman yang bisa diekstrak pypdf."""
    count = len(pages)
    page_ids = [3 + 2 * i for i in range(count)]
    font_id = 3 + 2 * count
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [%s] /Count %d >>"
        % (b" ".join(b"%d 0 R" % pid for pid in page_ids), count),
    ]
    for pid, text in zip(page_ids, pages, strict=True):
        stream = f"BT /F1 12 Tf 72 720 Td ({text}) Tj ET".encode()
        objects.append(
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents %d 0 R"
            b" /Resources << /Font << /F1 %d 0 R >> >> >>" % (pid + 1, font_id)
        )
        objects.append(b"<< /Length %d >>\nstream\n%s\nendstream" % (len(stream), stream))
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += b"%d 0 obj\n%s\nendobj\n" % (number, body)
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % offset for offset in offsets)
    out += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (
        len(objects) + 1,
        xref,
    )
    return bytes(out)


def addr(ip: str) -> tuple:
    family = socket.AF_INET6 if ":" in ip else socket.AF_INET
    return (family, socket.SOCK_STREAM, 6, "", (ip, 443))


def test_public_address_skips_internal_ipv6_next_to_public_ipv4():
    # Pola DNS rekrutmen.ekon.go.id: IPv6 ULA (fd00::/8) di samping IPv4 publik.
    chosen = public_address([addr("fd00:aa:bb:21a0::6712:7535"), addr("103.18.117.53")])
    assert chosen[4][0] == "103.18.117.53"


@pytest.mark.parametrize(
    "ips", [["10.0.0.5"], ["127.0.0.1", "::1"], ["fd00::1", "192.168.1.2"], ["224.0.0.1"], []]
)
def test_public_address_rejects_when_nothing_is_public(ips):
    with pytest.raises(HTTPException) as error:
        public_address([addr(ip) for ip in ips])
    assert error.value.status_code == 422


def test_html_text_drops_scripts_and_collapses_whitespace():
    html = (
        b"<html><head><title>x</title></head><body><script>var a=1</script>"
        b"<h1>Magang Data</h1>\n<p>Menganalisis   data penjualan dengan SQL.</p></body></html>"
    )
    text = source_text("text/html", html, "utf-8")
    assert text == "Magang Data Menganalisis data penjualan dengan SQL."


def test_pdf_text_starts_at_page_fragment():
    pdf = make_pdf(
        [
            "Pengumuman umum program pemagangan nasional",
            "Formasi Analis Kebijakan magang dengan kualifikasi Ekonomi",
        ]
    )
    whole = source_text("application/pdf", pdf, "utf-8")
    assert "Pengumuman umum" in whole and "Analis Kebijakan" in whole
    from_page_two = source_text("application/pdf", pdf, "utf-8", "page=2")
    assert from_page_two.startswith("Formasi Analis Kebijakan")
    # Halaman di luar jangkauan: baca dari awal, bukan galat.
    assert source_text("application/pdf", pdf, "utf-8", "page=9").startswith("Pengumuman")


def test_pdf_served_as_octet_stream_is_detected_by_signature():
    pdf = make_pdf(["Lowongan magang backend memakai Python dan PostgreSQL"])
    assert "Python" in source_text("application/octet-stream", pdf, "utf-8")


def test_unreadable_sources_are_rejected():
    for mime, body in (
        ("application/octet-stream", b"\x00\x01 bukan pdf"),
        ("application/pdf", b"%PDF-rusak total"),
        ("text/html", b"<p>pendek</p>"),
    ):
        with pytest.raises(HTTPException) as error:
            source_text(mime, body, "utf-8")
        assert error.value.status_code == 422
