import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import PDFParser from 'pdf2json';

export const runtime = "nodejs";
export const maxDuration = 60;

const genAI = new GoogleGenerativeAI(
    process.env.NEXT_PUBLIC_GEMINI_API_KEY || ""
);

interface Transaction {
    txnDate: string;
    valueDate: string;
    description: string;
    debit: number | null;
    credit: number | null;
    balance: number;
}

interface TransactionResponse {
    transactions: Transaction[];
}

/**
 * Extract text from PDF using pdf2json
 */
async function extractPDFText(buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
        const pdfParser = new PDFParser();

        pdfParser.on('pdfParser_dataError', (errData: any) => {
            reject(new Error(errData.parserError || 'PDF parsing failed'));
        });

        pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
            let fullText = '';

            if (pdfData.Pages && Array.isArray(pdfData.Pages)) {
                pdfData.Pages.forEach((page: any) => {
                    if (page.Texts && Array.isArray(page.Texts)) {
                        page.Texts.forEach((text: any) => {
                            if (text.R && Array.isArray(text.R)) {
                                text.R.forEach((r: any) => {
                                    if (r.T) {
                                        fullText += decodeURIComponent(r.T) + ' ';
                                    }
                                });
                            }
                        });
                    }
                });
            }

            resolve(fullText.trim());
        });

        pdfParser.parseBuffer(buffer);
    });
}

/**
 * Validate transaction data structure
 */
function validateTransactions(data: any): TransactionResponse {
    if (!data || typeof data !== 'object') {
        throw new Error('Invalid response format from AI');
    }

    if (!Array.isArray(data.transactions)) {
        throw new Error('Transactions array not found in response');
    }

    // Validate each transaction
    const validatedTransactions: Transaction[] = data.transactions.map((txn: any, index: number) => {
        if (!txn || typeof txn !== 'object') {
            throw new Error(`Invalid transaction at index ${index}`);
        }

        return {
            txnDate: txn.txnDate || null,
            valueDate: txn.valueDate || null,
            description: txn.description || '',
            debit: typeof txn.debit === 'number' ? txn.debit : null,
            credit: typeof txn.credit === 'number' ? txn.credit : null,
            balance: typeof txn.balance === 'number' ? txn.balance : 0,
        };
    });

    return { transactions: validatedTransactions };
}

export async function POST(request: NextRequest): Promise<NextResponse> {
    const startTime = Date.now();

    try {
        const formData = await request.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const fileType = file.type.toLowerCase();

        // Check if Gemini API key is configured
        if (!process.env.NEXT_PUBLIC_GEMINI_API_KEY) {
            return NextResponse.json(
                { error: "Gemini API key not configured. Please add NEXT_PUBLIC_GEMINI_API_KEY to your .env file." },
                { status: 500 }
            );
        }

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: {
                responseMimeType: "application/json",
            },
        });

        let result;

        // Enhanced prompt for better extraction
        const bankStatementPrompt = `You are an expert AI specialized in extracting bank statement transactions.

TASK: Extract ALL transactions from this bank statement document.

OUTPUT FORMAT (STRICT JSON):
{
  "transactions": [
    {
      "txnDate": "YYYY-MM-DD",
      "valueDate": "YYYY-MM-DD",
      "description": "Clean transaction description",
      "debit": <number or null>,
      "credit": <number or null>,
      "balance": <number>
    }
  ]
}

EXTRACTION RULES:
1. Extract EVERY transaction row from the statement
2. txnDate & valueDate: Convert to YYYY-MM-DD format (from DD/MM/YYYY, DD-MM-YYYY, or any other format)
3. description: Clean text, remove extra spaces, preserve important details
4. debit: Numeric value only (no currency symbols like ₹, $, etc.), null if not a debit transaction
5. credit: Numeric value only (no currency symbols), null if not a credit transaction
6. balance: Numeric value only (running balance after transaction)
7. If a field is missing or unclear, use null for optional fields (debit/credit)
8. Return ONLY valid JSON - no markdown, no explanations, no extra text

IMPORTANT:
- Be thorough - extract ALL transactions
- Preserve transaction order (chronological)
- Clean up descriptions (remove line breaks, extra spaces)
- Ensure numbers are actual numbers, not strings
`;

        // For PDFs, send the original file for better accuracy
        if (fileType === 'application/pdf') {
            const base64PDF = buffer.toString("base64");

            result = await model.generateContent([
                {
                    inlineData: {
                        mimeType: "application/pdf",
                        data: base64PDF,
                    },
                },
                bankStatementPrompt,
            ]);
        } else {
            // For other file types, extract text first then send to AI
            let extractedText = '';

            if (fileType.startsWith('image/')) {
                // For images, use Tesseract
                const Tesseract = (await import('tesseract.js')).default;
                const ocrResult = await Tesseract.recognize(buffer, 'eng');
                extractedText = ocrResult.data.text;
            } else if (
                fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                fileType === 'application/msword'
            ) {
                // For Word documents
                // eslint-disable-next-line @typescript-eslint/no-var-requires
                const mammoth = require('mammoth');
                const wordResult = await mammoth.extractRawText({ buffer });
                extractedText = wordResult.value;
            } else {
                return NextResponse.json(
                    { error: `Unsupported file type: ${fileType}. Supported: PDF, Images (PNG, JPG, JPEG), Word (DOC, DOCX)` },
                    { status: 400 }
                );
            }

            const textPrompt = `${bankStatementPrompt}

EXTRACTED TEXT FROM DOCUMENT:
${extractedText}

Extract all transactions following the rules above.`;

            result = await model.generateContent(textPrompt);
        }

        let text = result.response.text();

        // Remove accidental markdown formatting
        text = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

        // Parse and validate the response
        const parsed = JSON.parse(text);
        const validated = validateTransactions(parsed);

        const processingTime = Date.now() - startTime;

        // Return the exact format requested with metadata
        return NextResponse.json({
            ...validated,
            _metadata: {
                fileName: file.name,
                fileType: fileType,
                fileSize: file.size,
                transactionCount: validated.transactions.length,
                processingTime: `${processingTime}ms`,
                timestamp: new Date().toISOString(),
            }
        }, { status: 200 });

    } catch (error: any) {
        console.error("Extraction error:", error);

        // Provide detailed error messages
        let errorMessage = "Failed to extract transactions from the document.";

        if (error.message?.includes('JSON')) {
            errorMessage = "AI returned invalid format. Please try again or use a clearer document.";
        } else if (error.message?.includes('API key')) {
            errorMessage = "Gemini API key is invalid or missing.";
        } else if (error.message) {
            errorMessage = error.message;
        }

        return NextResponse.json(
            {
                error: errorMessage,
                details: process.env.NODE_ENV === 'development' ? error.stack : undefined
            },
            { status: 500 }
        );
    }
}
