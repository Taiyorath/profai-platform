"""
RAG Engine — PDF Processing & Semantic Retrieval
Properly handles PDFs including those with bad character encoding.
"""

import os
import re
from langchain_community.document_loaders import PyPDFLoader
try:
    from langchain_text_splitters import RecursiveCharacterTextSplitter
except ImportError:
    from langchain.text_splitter import RecursiveCharacterTextSplitter  # fallback for older langchain
from langchain_community.vectorstores import Chroma
try:
    from langchain_huggingface import HuggingFaceEmbeddings as SentenceTransformerEmbeddings
except ImportError:
    from langchain_community.embeddings import HuggingFaceEmbeddings as SentenceTransformerEmbeddings
from langchain_core.documents import Document

# Lazy-loaded embeddings model to save RAM on startup
_embeddings_instance = None

def _get_embeddings():
    global _embeddings_instance
    if _embeddings_instance is None:
        print("🧠 Loading SentenceTransformerEmbeddings into RAM...")
        _embeddings_instance = SentenceTransformerEmbeddings(model_name="all-MiniLM-L6-v2")
        # Note: requires 'pip install sentence-transformers langchain-huggingface'
    return _embeddings_instance


def _fix_spaced_text(text: str) -> str:
    """
    Smartly fix PDFs where individual characters are spaced out.
    e.g. "h e l l o w o r l d" → "hello world"
    
    IMPORTANT: Only collapses spaces within a RUN of single characters.
    Normal words like "Computer Science" are NOT affected.
    """
    # Detect runs of 4+ single chars separated by spaces: "h e l l o"
    # Replace spaces within such runs only
    def collapse_run(m):
        return m.group(0).replace(' ', '')

    # Match sequences of (single-char space)+ single-char — at least 4 chars in the run
    text = re.sub(r'(?<!\w)(?:[a-zA-Z] ){3,}[a-zA-Z](?!\w)', collapse_run, text)
    return text


def _clean_pdf_text(text: str) -> str:
    """
    Full cleaning pipeline for raw PDF text.
    Preserves real word boundaries.
    """
    # Step 1: Fix spaced-out character sequences only
    text = _fix_spaced_text(text)

    # Step 2: Fix missing space after punctuation
    text = re.sub(r'([.!?,:;])([A-Z])', r'\1 \2', text)

    # Step 3: Fix camelCase runs from merged words (e.g. "ComputerScience" → "Computer Science")
    # Only split when lowercase is directly followed by uppercase (no space)
    text = re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', text)

    # Step 4: Remove obvious garbage (sequences of numbers/symbols with no letters)
    lines = text.split('\n')
    cleaned_lines = []
    for line in lines:
        stripped = line.strip()
        # Skip lines that are just numbers, bullets, or very short
        if stripped and len(stripped) > 3 and re.search(r'[a-zA-Z]{2,}', stripped):
            cleaned_lines.append(stripped)
    text = ' '.join(cleaned_lines)

    # Step 5: Collapse multiple spaces
    text = re.sub(r' {2,}', ' ', text)

    return text.strip()


def process_pdf(pdf_path: str, session_id: str):
    """
    Load a PDF, clean it properly, split into chunks, and store in ChromaDB.
    """
    try:
        os.makedirs("./chroma_db", exist_ok=True)

        # Load PDF pages
        loader = PyPDFLoader(pdf_path)
        pages = loader.load()

        if not pages:
            raise ValueError("PDF has no content or failed to load.")

        # Clean each page
        for page in pages:
            page.page_content = _clean_pdf_text(page.page_content)

        # Remove effectively empty pages
        pages = [p for p in pages if len(p.page_content.strip()) > 30]

        if not pages:
            raise ValueError("PDF has no readable text after cleaning.")

        # Split into chunks
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=600,
            chunk_overlap=100,
            separators=["\n\n", ". ", "! ", "? ", ", ", " "]
        )
        chunks = splitter.split_documents(pages)

        # Filter out any empty or garbage chunks
        valid_chunks = [
            c for c in chunks
            if c.page_content
            and len(c.page_content.strip()) > 30
            and re.search(r'[a-zA-Z]{3,}', c.page_content)  # must have real words
        ]

        if not valid_chunks:
            # Last resort: try one more time with a very loose check
            all_text = " ".join(p.page_content for p in pages)
            if len(all_text.strip()) > 10:
                valid_chunks = [Document(page_content=all_text[:5000], metadata={"page": 0})]
            else:
                raise ValueError("PDF contains no readable text. It might be scanned or image-based.")

        print(f"📄 {len(pages)} pages → {len(valid_chunks)} clean chunks stored")

        vectorstore = Chroma.from_documents(
            valid_chunks,
            _get_embeddings(),
            collection_name=f"session_{session_id}",
            persist_directory="./chroma_db"
        )

        full_text = "\n\n".join(p.page_content for p in pages)
        pages_data = [
            {"page_num": p.metadata.get("page", idx) + 1, "text": p.page_content}
            for idx, p in enumerate(pages)
        ]

        print(f"✅ PDF indexed for session {session_id} ({len(pages)} pages)")
        return {
            "vectorstore": vectorstore,
            "full_text": full_text,
            "pages": pages_data,
            "total_pages": len(pages)
        }

    except Exception as e:
        print(f"❌ PDF processing error: {e}")
        raise


def retrieve_context(query: str, session_id: str, k: int = 8) -> str:
    """
    Retrieve the most relevant content from the indexed PDF.
    For generic topics, returns a broad overview of the document.
    """
    GENERIC_TOPICS = {
        "about", "topic", "content", "this", "that", "pdf",
        "document", "text", "lecture", "all", "everything", "general"
    }
    is_generic = query.strip().lower() in GENERIC_TOPICS or len(query.strip()) < 4

    try:
        vectorstore = Chroma(
            collection_name=f"session_{session_id}",
            embedding_function=_get_embeddings(),
            persist_directory="./chroma_db"
        )

        if is_generic:
            print(f"⚠️ Generic query '{query}' — fetching broad PDF overview")
            all_data = vectorstore.get()
            docs_text = all_data.get("documents", [])
            if docs_text:
                # Take a spread across the document for a proper overview
                step = max(1, len(docs_text) // k)
                sampled = docs_text[::step][:k]
                overview = "\n\n".join(d for d in sampled if d and len(d.strip()) > 30)
                if overview:
                    return overview
            # Fallback: search with broad keywords instead of generic query
            query = "introduction overview key concepts summary"

        docs = vectorstore.similarity_search(query, k=k)

        if not docs:
            return "No relevant content found in the uploaded document."

        return "\n\n".join(d.page_content for d in docs)

    except Exception as e:
        print(f"❌ Retrieval error: {e}")
        return "Error retrieving content from the document."


def search_stored_document(query: str, full_text: str = "", pages: list = None, k: int = 5) -> str:
    """
    Search directly across the stored PDF pages and full text for accurate terminal Q&A answers.
    Combines exact phrase matching, word overlap, and page-level ranking.
    """
    if not query.strip():
        return ""

    query_clean = query.lower().strip()
    q_words = set(re.findall(r'\b\w{3,}\b', query_clean))
    stopwords = {"what", "when", "where", "which", "who", "whom", "whose", "why", "how", "does", "explain", "about", "tell", "this", "that", "the"}
    keywords = q_words - stopwords
    if not keywords:
        keywords = q_words

    matched_chunks = []

    # Search in structured pages if available
    if pages and isinstance(pages, list):
        for p in pages:
            p_num = p.get("page_num", 1)
            p_text = p.get("text", "")
            if not p_text.strip():
                continue
            # Break page into paragraphs
            paras = [para.strip() for para in p_text.split("\n\n") if len(para.strip()) > 30]
            for para in paras:
                p_lower = para.lower()
                score = 0
                # Exact query match boost
                if query_clean in p_lower:
                    score += 15
                # Keyword matches
                matches = sum(1 for kw in keywords if kw in p_lower)
                score += matches * 3
                if score > 0:
                    matched_chunks.append((score, f"[Page {p_num}] {para}"))

    # Fallback to splitting full_text if pages are empty
    elif full_text:
        paras = [para.strip() for para in full_text.split("\n\n") if len(para.strip()) > 30]
        for idx, para in enumerate(paras):
            p_lower = para.lower()
            score = 0
            if query_clean in p_lower:
                score += 15
            matches = sum(1 for kw in keywords if kw in p_lower)
            score += matches * 3
            if score > 0:
                matched_chunks.append((score, para))

    matched_chunks.sort(key=lambda x: x[0], reverse=True)
    top_chunks = [chunk for _, chunk in matched_chunks[:k]]

    return "\n\n".join(top_chunks) if top_chunks else ""


def cleanup_session(session_id: str):
    """Delete ChromaDB collection for a completed session."""
    try:
        import chromadb
        # Use raw chromadb client — langchain Chroma wrapper doesn't expose delete_collection()
        raw_client = chromadb.PersistentClient(path="./chroma_db")
        raw_client.delete_collection(f"session_{session_id}")
        print(f"✅ Session {session_id} cleaned up")
    except Exception as e:
        print(f"⚠️ Could not clean up session: {e}")
