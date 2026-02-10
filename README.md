# Docsera.ai - Production-Grade OCR System

A modern, production-ready OCR (Optical Character Recognition) system built with Next.js 16, featuring a beautiful UI and support for multiple file formats.

## 🚀 Features

### ✨ Core Capabilities
- **Multi-Format Support**: Process images (PNG, JPG, JPEG, WebP, GIF, BMP), PDFs, and Word documents (DOC, DOCX)
- **AI-Powered OCR**: Uses Tesseract.js for accurate text extraction from images
- **Gemini AI Enhancement**: Intelligent document understanding and structured data extraction
- **Bank Statement Extraction**: Specialized endpoint for extracting transaction data from bank statements
- **PDF Text Extraction**: Extract text from PDF documents with metadata using pdf2json
- **Word Document Processing**: Extract text from Microsoft Word files
- **JSON Response Format**: All results returned in structured JSON format
- **Null Handling**: Returns `null` when no data is found

### 🤖 AI-Enhanced Extraction
- **Intelligent Document Analysis**: Gemini 2.0 Flash analyzes extracted content for better accuracy
- **Structured Data**: Automatically structures data based on document type
  - **Bank Statements**: Transactions, account info, balances
  - **Invoices**: Invoice details, line items, totals
  - **General Documents**: Key entities, dates, amounts, addresses
- **Smart Field Detection**: Automatically identifies and extracts relevant fields
- **Date Normalization**: Converts dates to YYYY-MM-DD format
- **Number Extraction**: Extracts numeric values without currency symbols

### 🎨 Production-Grade UI
- **Modern Design**: Beautiful gradient backgrounds with glassmorphism effects
- **Drag & Drop**: Intuitive file upload with drag-and-drop support
- **Real-time Progress**: Visual progress indicators during processing
- **Responsive Layout**: Optimized for desktop, tablet, and mobile devices
- **Dark Mode Support**: Full dark mode compatibility
- **Smooth Animations**: Fade-in effects and micro-interactions

### 📊 Advanced Features
- **Confidence Scoring**: OCR confidence levels for image processing
- **Detailed Metadata**: File size, processing time, timestamps, page counts
- **Structured Data**: Blocks, words, and lines extraction from images
- **Error Handling**: Comprehensive error messages and graceful failures
- **Download JSON**: Export results as JSON files
- **Copy to Clipboard**: Quick copy functionality for JSON responses

## 🛠️ Technology Stack

- **Framework**: Next.js 16.1.6 with App Router
- **Runtime**: Node.js with 60-second timeout for large files
- **AI Engine**: Google Gemini 2.0 Flash for intelligent extraction
- **OCR Engine**: Tesseract.js (client & server-side)
- **PDF Processing**: pdf2json (pure JavaScript, no native dependencies)
- **Word Processing**: mammoth
- **UI Components**: Custom components with Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom design tokens
- **File Upload**: react-dropzone
- **TypeScript**: Full type safety

## 📁 Project Structure

```
docsera.ai/
├── app/
│   ├── api/
│   │   └── ocr/
│   │       └── route.ts          # OCR API endpoint
│   ├── globals.css               # Global styles & animations
│   ├── layout.tsx                # Root layout with metadata
│   └── page.tsx                  # Main page
├── components/
│   ├── ocr-uploader.tsx          # Main OCR component
│   └── ui/
│       ├── button.tsx            # Button component
│       ├── card.tsx              # Card component
│       └── progress.tsx          # Progress bar component
├── lib/
│   ├── ocr-processor.ts          # OCR processing utilities
│   └── utils.ts                  # Utility functions
└── package.json
```

## 🚦 Getting Started

### Prerequisites
- Node.js 20+ installed
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd docsera.ai
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Gemini API Key** (Required for AI enhancement)
   - Get your API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
   - Create a `.env.local` file in the root directory:
   ```bash
   NEXT_PUBLIC_GEMINI_API_KEY=your_api_key_here
   ```
   - Or copy from the example file:
   ```bash
   cp .env.example .env.local
   ```
   - Edit `.env.local` and add your API key

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Build for Production

```bash
npm run build
npm start
```

## 📖 API Documentation

### POST `/api/ocr`

Upload a file for OCR processing.

#### Request
- **Method**: `POST`
- **Content-Type**: `multipart/form-data`
- **Body**: FormData with `file` field

#### Response Format

```json
{
  "success": true,
  "data": {
    "text": "Extracted text content...",
    "confidence": 95.5,
    "blocks": [...],
    "words": [...],
    "lines": [...],
    "structured": {
      "numpages": 3,
      "info": {...},
      "metadata": {...}
    }
  },
  "metadata": {
    "fileName": "document.pdf",
    "fileType": "application/pdf",
    "fileSize": 1024000,
    "processingTime": 2500,
    "timestamp": "2026-02-10T12:30:00.000Z",
    "pages": 3
  }
}
```

#### Error Response

```json
{
  "success": false,
  "data": null,
  "metadata": {
    "fileName": "document.pdf",
    "fileType": "application/pdf",
    "fileSize": 1024000,
    "processingTime": 150,
    "timestamp": "2026-02-10T12:30:00.000Z"
  },
  "error": "Error message describing what went wrong"
}
```

#### Supported File Types

| Format | MIME Type | Extensions |
|--------|-----------|------------|
| Images | `image/*` | .png, .jpg, .jpeg, .webp, .gif, .bmp |
| PDF | `application/pdf` | .pdf |
| Word | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | .docx |
| Word (Legacy) | `application/msword` | .doc |

### POST `/api/extract`

Extract structured transaction data from bank statements.

#### Request
- **Method**: `POST`
- **Content-Type**: `multipart/form-data`
- **Body**: FormData with `file` field

#### Response Format

```json
{
  "transactions": [
    {
      "txnDate": "2025-10-01",
      "valueDate": "2025-10-01",
      "description": "OTHPOS527406698687IND*LinkedIn (PGSI) MUMBAI",
      "debit": 749.25,
      "credit": null,
      "balance": 400770.68
    },
    {
      "txnDate": "2025-10-03",
      "valueDate": "2025-10-03",
      "description": "UPI/CR/603309571247/PRASAD T/SBIN/9493137607/babai",
      "debit": null,
      "credit": 15000,
      "balance": 377024.68
    }
  ],
  "_metadata": {
    "fileName": "bank_statement.pdf",
    "fileType": "application/pdf",
    "fileSize": 245678,
    "transactionCount": 23,
    "processingTime": "3245ms",
    "timestamp": "2026-02-10T14:30:00.000Z"
  }
}
```

#### Error Response

```json
{
  "error": "Failed to extract transactions from the document.",
  "details": "Error stack trace (only in development mode)"
}
```

#### Transaction Fields

| Field | Type | Description |
|-------|------|-------------|
| `txnDate` | `string` | Transaction date in YYYY-MM-DD format |
| `valueDate` | `string` | Value date in YYYY-MM-DD format |
| `description` | `string` | Clean transaction description |
| `debit` | `number \| null` | Debit amount (null if not a debit) |
| `credit` | `number \| null` | Credit amount (null if not a credit) |
| `balance` | `number` | Account balance after transaction |


## 🎯 Usage Examples

### Using the Web Interface

1. **Upload a File**
   - Drag and drop a file onto the upload area, or
   - Click the upload area to browse and select a file

2. **Process the File**
   - Click the "Extract Text" button
   - Watch the progress indicator

3. **View Results**
   - See extracted text in the preview
   - View complete JSON response
   - Check metadata and confidence scores

4. **Export Results**
   - Download JSON file
   - Copy to clipboard

### Using the API Programmatically

```javascript
// JavaScript/TypeScript example
const formData = new FormData();
formData.append('file', fileInput.files[0]);

const response = await fetch('/api/ocr', {
  method: 'POST',
  body: formData,
});

const result = await response.json();

if (result.success) {
  console.log('Extracted text:', result.data.text);
  console.log('Confidence:', result.data.confidence);
} else {
  console.error('Error:', result.error);
}
```

```python
# Python example
import requests

with open('document.pdf', 'rb') as f:
    files = {'file': f}
    response = requests.post('http://localhost:3000/api/ocr', files=files)
    result = response.json()
    
    if result['success']:
        print('Extracted text:', result['data']['text'])
    else:
        print('Error:', result['error'])
```

```bash
# cURL example
curl -X POST http://localhost:3000/api/ocr \
  -F "file=@document.pdf" \
  -H "Content-Type: multipart/form-data"
```

### Using the Bank Statement Extractor

#### Web Interface

1. **Navigate to the Extractor**
   - Click "Bank Statement Extractor" button on the homepage, or
   - Go directly to `/extract`

2. **Upload Bank Statement**
   - Drag and drop your bank statement (PDF, Image, or Word), or
   - Click to browse and select the file

3. **Extract Transactions**
   - Click "Extract Transactions" button
   - Watch the progress indicator

4. **View Results**
   - See summary cards with totals (debits, credits, balance)
   - Browse transactions in a formatted table
   - View complete JSON response

5. **Export Data**
   - Download JSON file for integration
   - Copy to clipboard for quick use

#### API Usage

```javascript
// JavaScript/TypeScript example
const formData = new FormData();
formData.append('file', bankStatementFile);

const response = await fetch('/api/extract', {
  method: 'POST',
  body: formData,
});

const result = await response.json();

if (result.transactions) {
  console.log('Transactions:', result.transactions);
  console.log('Total transactions:', result._metadata.transactionCount);
  
  // Calculate totals
  const totalDebit = result.transactions.reduce((sum, txn) => sum + (txn.debit || 0), 0);
  const totalCredit = result.transactions.reduce((sum, txn) => sum + (txn.credit || 0), 0);
  
  console.log('Total Debits:', totalDebit);
  console.log('Total Credits:', totalCredit);
} else {
  console.error('Error:', result.error);
}
```

```python
# Python example
import requests
import json

with open('bank_statement.pdf', 'rb') as f:
    files = {'file': f}
    response = requests.post('http://localhost:3000/api/extract', files=files)
    result = response.json()
    
    if 'transactions' in result:
        print(f"Found {len(result['transactions'])} transactions")
        
        # Calculate totals
        total_debit = sum(txn.get('debit', 0) or 0 for txn in result['transactions'])
        total_credit = sum(txn.get('credit', 0) or 0 for txn in result['transactions'])
        
        print(f"Total Debits: {total_debit}")
        print(f"Total Credits: {total_credit}")
        
        # Save to file
        with open('transactions.json', 'w') as out:
            json.dump(result, out, indent=2)
    else:
        print('Error:', result.get('error'))
```

```bash
# cURL example
curl -X POST http://localhost:3000/api/extract \
  -F "file=@bank_statement.pdf" \
  -H "Content-Type: multipart/form-data" \
  | jq '.transactions | length'  # Count transactions using jq
```


## 🎨 UI Features

### Design System
- **Color Palette**: Indigo and purple gradients with dark mode support
- **Typography**: Geist Sans and Geist Mono fonts
- **Spacing**: Consistent 8px grid system
- **Animations**: Smooth fade-in and scale transitions
- **Shadows**: Layered shadow system for depth

### Responsive Breakpoints
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

## 🔒 Security Considerations

- **File Size Limits**: Configure max file size in Next.js config
- **File Type Validation**: Server-side MIME type checking
- **Timeout Protection**: 60-second max processing time
- **Error Sanitization**: Safe error messages without stack traces
- **Input Validation**: Comprehensive file validation

## ⚡ Performance

- **Optimized Processing**: Efficient buffer handling
- **Progress Tracking**: Real-time progress updates
- **Lazy Loading**: Dynamic imports for heavy dependencies
- **Caching**: Next.js automatic caching
- **Turbopack**: Fast development builds

## 🐛 Troubleshooting

### Common Issues

**Issue**: OCR processing is slow
- **Solution**: Large images take longer. Consider resizing images before upload.

**Issue**: PDF text extraction returns empty
- **Solution**: PDF might be image-based. Use OCR on individual pages.

**Issue**: Low confidence scores
- **Solution**: Ensure images are high quality and text is clear.

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on GitHub.

---

**Built with ❤️ using Next.js, Tesseract.js, and modern web technologies**
