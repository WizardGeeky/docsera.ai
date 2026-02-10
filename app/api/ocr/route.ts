import { NextRequest, NextResponse } from 'next/server';
import Tesseract from 'tesseract.js';
import PDFParser from 'pdf2json';
import { GoogleGenerativeAI } from '@google/generative-ai';

export const runtime = 'nodejs';
export const maxDuration = 60; // 60 seconds timeout

const genAI = new GoogleGenerativeAI(
    process.env.NEXT_PUBLIC_GEMINI_API_KEY || ''
);

interface OCRResponse {
    success: boolean;
    data: {
        text: string;
        confidence?: number;
        blocks?: any[];
        words?: any[];
        lines?: any[];
        structured?: any;
        aiEnhanced?: any; // Gemini AI enhanced extraction
    } | null;
    metadata: {
        fileName: string;
        fileType: string;
        fileSize: number;
        processingTime: number;
        timestamp: string;
        pages?: number;
        aiProcessed?: boolean;
    };
    error?: string;
}

/**
 * Enhance extracted text with Gemini AI for better accuracy and structure
 */
async function enhanceWithGemini(
    text: string,
    fileType: string,
    buffer?: Buffer
): Promise<any> {
    try {
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.0-flash-exp',
            generationConfig: {
                responseMimeType: 'application/json',
            },
        });

        // For PDFs, send the original file for better accuracy
        if (fileType === 'application/pdf' && buffer) {
            const base64PDF = buffer.toString('base64');

            const prompt = `
You are an AI specialized in document data extraction.

Extract ALL relevant information from this document.

For bank statements or financial documents, extract:
- transactions (array of transaction objects with txnDate, valueDate, description, debit, credit, balance)
- accountInfo (account number, holder name, bank name, etc.)
- summary (opening balance, closing balance, total credits, total debits)

For invoices, extract:
- invoiceNumber
- date
- vendor/customer details
- items (array of line items)
- totals

For general documents, extract:
- key entities (names, dates, amounts, addresses)
- structured data in appropriate format

Rules:
1. If a field is missing or not available, set it to null.
2. All amounts must be numbers only (no currency symbols).
3. Dates must be in YYYY-MM-DD format.
4. Return STRICT JSON ONLY.
5. No markdown or extra text.
6. Be comprehensive - extract ALL data points.

Return a well-structured JSON object with all extracted information.
`;

            const result = await model.generateContent([
                {
                    inlineData: {
                        mimeType: 'application/pdf',
                        data: base64PDF,
                    },
                },
                prompt,
            ]);

            let aiText = result.response.text();
            aiText = aiText.replace(/```json|```/g, '').trim();
            return JSON.parse(aiText);
        } else {
            // For text/images, use the extracted text
            const prompt = `
You are an AI specialized in document data extraction.

Given the following extracted text from a document, structure it into a clean JSON format.

Extract ALL relevant information such as:
- For financial documents: transactions, account info, balances
- For invoices: invoice details, line items, totals
- For general text: key entities, dates, amounts, structured data

Text to analyze:
${text}

Rules:
1. Return STRICT JSON ONLY.
2. No markdown or extra text.
3. Structure the data logically based on document type.
4. Use null for missing fields.
5. Format dates as YYYY-MM-DD.
6. Numbers should be numeric values only.

Return a comprehensive JSON object with all extracted and structured data.
`;

            const result = await model.generateContent(prompt);
            let aiText = result.response.text();
            aiText = aiText.replace(/```json|```/g, '').trim();
            return JSON.parse(aiText);
        }
    } catch (error) {
        console.error('Gemini AI enhancement error:', error);
        return null;
    }
}

/**
 * Process image files with OCR
 */
async function processImage(
    buffer: Buffer,
    fileName: string,
    fileType: string,
    fileSize: number,
    useAI: boolean = true
): Promise<OCRResponse> {
    const startTime = Date.now();

    try {
        const result = await Tesseract.recognize(buffer, 'eng', {
            logger: (m) => console.log(m),
        });

        const ocrData = result.data as any;
        const extractedText = ocrData.text || '';

        // Enhance with Gemini AI if enabled
        let aiEnhanced = null;
        if (useAI && extractedText.trim()) {
            aiEnhanced = await enhanceWithGemini(extractedText, fileType);
        }

        return {
            success: true,
            data: {
                text: extractedText,
                confidence: ocrData.confidence,
                blocks: ocrData.blocks || undefined,
                words: ocrData.words || undefined,
                lines: ocrData.lines || undefined,
                aiEnhanced: aiEnhanced,
            },
            metadata: {
                fileName,
                fileType,
                fileSize,
                processingTime: Date.now() - startTime,
                timestamp: new Date().toISOString(),
                aiProcessed: useAI && aiEnhanced !== null,
            },
        };
    } catch (error) {
        return {
            success: false,
            data: null,
            metadata: {
                fileName,
                fileType,
                fileSize,
                processingTime: Date.now() - startTime,
                timestamp: new Date().toISOString(),
                aiProcessed: false,
            },
            error: error instanceof Error ? error.message : 'OCR processing failed',
        };
    }
}

/**
 * Process PDF files using pdf2json
 */
async function processPDF(
    buffer: Buffer,
    fileName: string,
    fileType: string,
    fileSize: number,
    useAI: boolean = true
): Promise<OCRResponse> {
    const startTime = Date.now();

    return new Promise((resolve) => {
        try {
            const pdfParser = new PDFParser();

            pdfParser.on('pdfParser_dataError', (errData: any) => {
                resolve({
                    success: false,
                    data: null,
                    metadata: {
                        fileName,
                        fileType,
                        fileSize,
                        processingTime: Date.now() - startTime,
                        timestamp: new Date().toISOString(),
                        aiProcessed: false,
                    },
                    error: errData.parserError || 'PDF parsing failed',
                });
            });

            pdfParser.on('pdfParser_dataReady', async (pdfData: any) => {
                try {
                    // Extract text from all pages
                    let fullText = '';
                    const pageTexts: string[] = [];

                    if (pdfData.Pages && Array.isArray(pdfData.Pages)) {
                        pdfData.Pages.forEach((page: any) => {
                            let pageText = '';
                            if (page.Texts && Array.isArray(page.Texts)) {
                                page.Texts.forEach((text: any) => {
                                    if (text.R && Array.isArray(text.R)) {
                                        text.R.forEach((r: any) => {
                                            if (r.T) {
                                                pageText += decodeURIComponent(r.T) + ' ';
                                            }
                                        });
                                    }
                                });
                            }
                            pageTexts.push(pageText.trim());
                            fullText += pageText + '\n';
                        });
                    }

                    // Enhance with Gemini AI if enabled
                    let aiEnhanced = null;
                    if (useAI) {
                        aiEnhanced = await enhanceWithGemini(fullText, fileType, buffer);
                    }

                    resolve({
                        success: true,
                        data: {
                            text: fullText.trim() || '',
                            structured: {
                                numPages: pdfData.Pages?.length || 0,
                                pageTexts: pageTexts,
                                metadata: {
                                    title: pdfData.Meta?.Title || '',
                                    author: pdfData.Meta?.Author || '',
                                    creator: pdfData.Meta?.Creator || '',
                                },
                            },
                            aiEnhanced: aiEnhanced,
                        },
                        metadata: {
                            fileName,
                            fileType,
                            fileSize,
                            processingTime: Date.now() - startTime,
                            timestamp: new Date().toISOString(),
                            pages: pdfData.Pages?.length || 0,
                            aiProcessed: useAI && aiEnhanced !== null,
                        },
                    });
                } catch (error) {
                    resolve({
                        success: false,
                        data: null,
                        metadata: {
                            fileName,
                            fileType,
                            fileSize,
                            processingTime: Date.now() - startTime,
                            timestamp: new Date().toISOString(),
                            aiProcessed: false,
                        },
                        error: error instanceof Error ? error.message : 'PDF text extraction failed',
                    });
                }
            });

            pdfParser.parseBuffer(buffer);
        } catch (error) {
            resolve({
                success: false,
                data: null,
                metadata: {
                    fileName,
                    fileType,
                    fileSize,
                    processingTime: Date.now() - startTime,
                    timestamp: new Date().toISOString(),
                    aiProcessed: false,
                },
                error: error instanceof Error ? error.message : 'PDF processing failed',
            });
        }
    });
}

/**
 * Process Word documents
 */
async function processWord(
    buffer: Buffer,
    fileName: string,
    fileType: string,
    fileSize: number,
    useAI: boolean = true
): Promise<OCRResponse> {
    const startTime = Date.now();

    try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ buffer });
        const extractedText = result.value || '';

        // Enhance with Gemini AI if enabled
        let aiEnhanced = null;
        if (useAI && extractedText.trim()) {
            aiEnhanced = await enhanceWithGemini(extractedText, fileType);
        }

        return {
            success: true,
            data: {
                text: extractedText,
                structured: {
                    messages: result.messages,
                },
                aiEnhanced: aiEnhanced,
            },
            metadata: {
                fileName,
                fileType,
                fileSize,
                processingTime: Date.now() - startTime,
                timestamp: new Date().toISOString(),
                aiProcessed: useAI && aiEnhanced !== null,
            },
        };
    } catch (error) {
        return {
            success: false,
            data: null,
            metadata: {
                fileName,
                fileType,
                fileSize,
                processingTime: Date.now() - startTime,
                timestamp: new Date().toISOString(),
                aiProcessed: false,
            },
            error: error instanceof Error ? error.message : 'Word document processing failed',
        };
    }
}

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File;
        const useAI = formData.get('useAI') !== 'false'; // Default to true

        if (!file) {
            return NextResponse.json(
                {
                    success: false,
                    data: null,
                    metadata: {
                        fileName: '',
                        fileType: '',
                        fileSize: 0,
                        processingTime: 0,
                        timestamp: new Date().toISOString(),
                        aiProcessed: false,
                    },
                    error: 'No file provided',
                } as OCRResponse,
                { status: 400 }
            );
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const fileType = file.type.toLowerCase();
        const fileName = file.name;
        const fileSize = file.size;

        let result: OCRResponse;

        // Route to appropriate processor
        if (fileType.startsWith('image/')) {
            result = await processImage(buffer, fileName, fileType, fileSize, useAI);
        } else if (fileType === 'application/pdf') {
            result = await processPDF(buffer, fileName, fileType, fileSize, useAI);
        } else if (
            fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
            fileType === 'application/msword'
        ) {
            result = await processWord(buffer, fileName, fileType, fileSize, useAI);
        } else {
            result = {
                success: false,
                data: null,
                metadata: {
                    fileName,
                    fileType,
                    fileSize,
                    processingTime: 0,
                    timestamp: new Date().toISOString(),
                    aiProcessed: false,
                },
                error: `Unsupported file type: ${fileType}. Supported types: Images (PNG, JPG, JPEG, WebP), PDF, Word documents (DOCX, DOC)`,
            };
        }

        // If no data found, return null
        if (result.success && result.data && !result.data.text.trim()) {
            result.data = null;
        }

        return NextResponse.json(result, {
            status: result.success ? 200 : 400,
        });
    } catch (error) {
        console.error('OCR API Error:', error);
        return NextResponse.json(
            {
                success: false,
                data: null,
                metadata: {
                    fileName: '',
                    fileType: '',
                    fileSize: 0,
                    processingTime: 0,
                    timestamp: new Date().toISOString(),
                    aiProcessed: false,
                },
                error: error instanceof Error ? error.message : 'Internal server error',
            } as OCRResponse,
            { status: 500 }
        );
    }
}
