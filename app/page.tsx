import OCRUploader from "@/components/ocr-uploader";
import Link from "next/link";

export default function Home() {
  return (
    <div>
      <div className="fixed top-4 right-4 z-50">
        <Link
          href="/extract"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-lg transition-all duration-300 hover:scale-105 font-medium"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Bank Statement Extractor
        </Link>
      </div>
      <OCRUploader />
    </div>
  );
}
