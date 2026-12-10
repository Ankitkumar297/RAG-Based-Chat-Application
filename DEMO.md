# Demo script and recording checklist

**Video status: pending manual recording.**

1. Open the landing page. Create an account and log in.
2. Upload a text-based PDF. Wait until its status is Ready; explain that indexing is real and may take time.
3. Select it, ask a factual question, open the citation panel and original PDF page.
4. Upload a table-heavy PDF. Ask a numerical question and verify the answer against the original page. If extraction fails, describe the limitation honestly.
5. Ask something absent from the selected documents and show the insufficient evidence response.
6. Replace a PDF with a newer version, wait for Ready, and ask the same question again. Show the version number.
7. Create a second account. Verify the first account's documents and chats do not appear; attempt a direct private PDF URL.
8. Return to the first account and delete a document. Ask again to show its content is no longer retrievable.
9. Show the responsive layout and explain the most important decision: storing active version pointers and enforcing retrieval through ownership joins in PostgreSQL. This keeps version switching and privacy checks close to the data. A separate vector service could scale independently but adds a second authorization boundary and synchronization work.

Before recording: use only synthetic documents, verify the Gemini key works, clear unrelated account data, check screen resolution/audio, and avoid displaying secrets.
