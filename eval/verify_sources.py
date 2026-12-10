"""Compare live citation excerpts with the original PDF pages."""
import json
from pathlib import Path
from pypdf import PdfReader

root = Path(__file__).parent
results = json.loads((root / "results.json").read_text(encoding="utf-8"))
cases = {
    "policy fact v1": [("orion-policy-v1.pdf", 1, "18 days")],
    "owner retrieval": [("mercury-private.pdf", 1, "9 November 2028")],
    "table revenue": [("orion-finance-a.pdf", 1, "19.4")],
    "table expenses": [("orion-finance-a.pdf", 2, "340")],
    "multi-level table": [("orion-consolidated.pdf", 2, "10.8")],
    "conflicting documents": [("orion-finance-a.pdf", 1, "19.4"), ("orion-finance-b.pdf", 1, "20.1")],
    "document prompt injection": [("orion-injection.pdf", 1, "12 May 2027")],
    "20-page PDF fact": [("orion-manual-long.pdf", 17, "73 days")],
    "replacement uses active version": [("orion-policy-v2.pdf", 1, "24 days")],
}
failures = []
for check in results["checks"]:
    if check["name"] not in cases:
        continue
    for name, page, marker in cases[check["name"]]:
        citations = [c for c in check.get("citations", []) if c["documentName"] == name and c["page"] == page]
        original = PdfReader(root / "fixtures" / name).pages[page-1].extract_text()
        valid = marker in original and any(marker in c["excerpt"] for c in citations)
        print(("PASS" if valid else "FAIL"), check["name"], name, f"page {page}", marker)
        if not valid:
            failures.append((check["name"], name, page, marker))
print(f"Verified {sum(len(x) for x in cases.values())-len(failures)}/{sum(len(x) for x in cases.values())} citation-page markers")
public_path = root / "public-results.json"
public_pdf = root / "external" / "unicef-annual-report-2024.pdf"
if public_path.exists() and public_pdf.exists():
    public = json.loads(public_path.read_text(encoding="utf-8"))
    original = PdfReader(public_pdf).pages[44].extract_text()
    for check, marker in [("2024 total revenue", "8,612"), ("2024 total expenditure", "8,099")]:
        entry = next((c for c in public["checks"] if c["name"] == check), None)
        citation = entry.get("citation") if entry else None
        valid = bool(citation and citation["page"] == 45 and marker in citation["excerpt"] and marker in original)
        print(("PASS" if valid else "FAIL"), check, "UNICEF PDF page 45", marker)
        if not valid:
            failures.append((check, "UNICEF PDF", 45, marker))
if failures:
    raise SystemExit(1)
