import Tesseract from 'tesseract.js';

export interface OCRResult {
    success: boolean;
    data: {
        text: string;
        confidence: number;
        blocks?: any[];
        words?: any[];
        lines?: any[];
    } | null;
    metadata: {
        fileName: string;
        fileType: string;
        fileSize: number;
        processingTime: number;
        timestamp: string;
    };
    error?: string;
}

/**
 * Process image files using Tesseract.js OCR
 */
export async function processImageOCR(
    file: File
): Promise<OCRResult> {
    const startTime = Date.now();

    try {
        const result = await Tesseract.recognize(
            file,
            'eng',
            {
                logger: (m) => {
                    if (m.status === 'recognizing text') {
                        console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
                    }
                }
            }
        );

        const processingTime = Date.now() - startTime;

        const ocrData = result.data as any; // Type assertion for Tesseract result

        return {
            success: true,
            data: {
                text: ocrData.text || '',
                confidence: ocrData.confidence || 0,
                blocks: ocrData.blocks || undefined,
                words: ocrData.words || undefined,
                lines: ocrData.lines || undefined,
            },
            metadata: {
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                processingTime,
                timestamp: new Date().toISOString(),
            },
        };
    } catch (error) {
        return {
            success: false,
            data: null,
            metadata: {
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                processingTime: Date.now() - startTime,
                timestamp: new Date().toISOString(),
            },
            error: error instanceof Error ? error.message : 'Unknown error occurred',
        };
    }
}

/**
 * Extract text from PDF files
 */
export async function processPDFOCR(file: File): Promise<OCRResult> {
    const startTime = Date.now();

    try {
        // For PDF, we'll convert pages to images and then OCR
        // This is a simplified version - in production, you might want to use pdf.js
        const arrayBuffer = await file.arrayBuffer();

        // For now, return a placeholder - you'll need to implement PDF to image conversion
        // using a library like pdf.js or pdfjs-dist
        return {
            success: false,
            data: null,
            metadata: {
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                processingTime: Date.now() - startTime,
                timestamp: new Date().toISOString(),
            },
            error: 'PDF processing requires server-side implementation with pdf-parse',
        };
    } catch (error) {
        return {
            success: false,
            data: null,
            metadata: {
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                processingTime: Date.now() - startTime,
                timestamp: new Date().toISOString(),
            },
            error: error instanceof Error ? error.message : 'Unknown error occurred',
        };
    }
}

/**
 * Main OCR processor that routes to appropriate handler
 */
export async function processOCR(file: File): Promise<OCRResult> {
    const fileType = file.type.toLowerCase();

    // Image files
    if (fileType.startsWith('image/')) {
        return processImageOCR(file);
    }

    // PDF files
    if (fileType === 'application/pdf') {
        return processPDFOCR(file);
    }

    // Unsupported file type
    return {
        success: false,
        data: null,
        metadata: {
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            processingTime: 0,
            timestamp: new Date().toISOString(),
        },
        error: `Unsupported file type: ${fileType}. Please upload an image (PNG, JPG, JPEG, WebP) or PDF file.`,
    };
}
