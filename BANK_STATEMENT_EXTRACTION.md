# Docsera.ai - Bank Statement Transaction Extraction

## Overview

This document provides a comprehensive guide to using the bank statement transaction extraction feature.

## System Architecture

```
┌─────────────────────┐
│   Upload File       │
│  (PDF/Image/Word)   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  OCR Processing     │
│  - PDF: pdf2json    │
│  - Image: Tesseract │
│  - Word: mammoth    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Gemini AI          │
│  - Extract text     │
│  - Structure data   │
│  - Validate format  │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  JSON Response      │
│  - Transactions     │
│  - Metadata         │
└─────────────────────┘
```

## API Endpoints

### 1. `/api/extract` - Bank Statement Transaction Extraction

**Purpose**: Extract structured transaction data from bank statements

**Input**: Bank statement file (PDF, Image, Word)

**Output**: JSON with transaction array

**Example Response**:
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
    }
  ],
  "_metadata": {
    "fileName": "statement.pdf",
    "fileType": "application/pdf",
    "fileSize": 245678,
    "transactionCount": 23,
    "processingTime": "3245ms",
    "timestamp": "2026-02-10T14:30:00.000Z"
  }
}
```

### 2. `/api/ocr` - General OCR

**Purpose**: Extract text and structured data from any document

**Input**: Any supported document file

**Output**: JSON with text, metadata, and AI-enhanced data

## Transaction Data Structure

Each transaction object contains:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `txnDate` | `string` | Yes | Transaction date (YYYY-MM-DD) |
| `valueDate` | `string` | Yes | Value date (YYYY-MM-DD) |
| `description` | `string` | Yes | Transaction description |
| `debit` | `number \| null` | Yes | Debit amount (null if credit) |
| `credit` | `number \| null` | Yes | Credit amount (null if debit) |
| `balance` | `number` | Yes | Balance after transaction |

## Features

### ✅ Supported File Types
- **PDF**: Best for digital bank statements
- **Images**: PNG, JPG, JPEG, WebP, GIF, BMP
- **Word**: DOC, DOCX

### ✅ Data Extraction
- **Automatic Date Conversion**: Converts various date formats to YYYY-MM-DD
- **Currency Cleanup**: Removes currency symbols (₹, $, etc.)
- **Description Cleaning**: Removes extra spaces and formatting
- **Null Handling**: Properly handles missing debit/credit values

### ✅ Validation
- **Type Checking**: Ensures correct data types
- **Required Fields**: Validates all required fields are present
- **Number Validation**: Ensures amounts are numeric

### ✅ Metadata
- File information (name, type, size)
- Processing time
- Transaction count
- Timestamp

## Usage Examples

### Web Interface

1. Navigate to `http://localhost:3000/extract`
2. Upload your bank statement
3. Click "Extract Transactions"
4. View results in:
   - Summary cards (totals, counts)
   - Transaction table
   - JSON response

### API Integration

#### Node.js/JavaScript

```javascript
const fs = require('fs');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function extractTransactions(filePath) {
  const formData = new FormData();
  formData.append('file', fs.createReadStream(filePath));

  const response = await fetch('http://localhost:3000/api/extract', {
    method: 'POST',
    body: formData,
  });

  const result = await response.json();
  
  if (result.transactions) {
    console.log(`Extracted ${result.transactions.length} transactions`);
    
    // Calculate summary
    const summary = {
      totalDebit: result.transactions.reduce((sum, t) => sum + (t.debit || 0), 0),
      totalCredit: result.transactions.reduce((sum, t) => sum + (t.credit || 0), 0),
      openingBalance: result.transactions[0]?.balance || 0,
      closingBalance: result.transactions[result.transactions.length - 1]?.balance || 0,
    };
    
    console.log('Summary:', summary);
    return result;
  } else {
    console.error('Error:', result.error);
    throw new Error(result.error);
  }
}

// Usage
extractTransactions('./bank_statement.pdf')
  .then(data => console.log('Success!'))
  .catch(err => console.error('Failed:', err));
```

#### Python

```python
import requests
import json
from typing import Dict, List

def extract_transactions(file_path: str) -> Dict:
    """Extract transactions from bank statement"""
    
    with open(file_path, 'rb') as f:
        files = {'file': f}
        response = requests.post(
            'http://localhost:3000/api/extract',
            files=files
        )
    
    result = response.json()
    
    if 'transactions' in result:
        transactions = result['transactions']
        print(f"Extracted {len(transactions)} transactions")
        
        # Calculate summary
        total_debit = sum(t.get('debit', 0) or 0 for t in transactions)
        total_credit = sum(t.get('credit', 0) or 0 for t in transactions)
        opening_balance = transactions[0]['balance'] if transactions else 0
        closing_balance = transactions[-1]['balance'] if transactions else 0
        
        summary = {
            'total_debit': total_debit,
            'total_credit': total_credit,
            'opening_balance': opening_balance,
            'closing_balance': closing_balance,
            'net_change': closing_balance - opening_balance
        }
        
        print('Summary:', json.dumps(summary, indent=2))
        return result
    else:
        raise Exception(result.get('error', 'Unknown error'))

# Usage
if __name__ == '__main__':
    try:
        data = extract_transactions('bank_statement.pdf')
        
        # Save to file
        with open('transactions.json', 'w') as f:
            json.dump(data, f, indent=2)
        
        print('Saved to transactions.json')
    except Exception as e:
        print(f'Error: {e}')
```

## Best Practices

### 📄 File Preparation
1. **Use high-quality scans** for image-based statements
2. **Ensure text is readable** - avoid blurry or low-resolution images
3. **Use PDF when possible** - digital PDFs provide best accuracy
4. **Single statement per file** - don't combine multiple statements

### 🎯 Accuracy Tips
1. **Check date formats** - ensure dates are clear in the source
2. **Verify amounts** - compare extracted totals with statement totals
3. **Review descriptions** - check for any truncation or formatting issues
4. **Validate balance** - ensure running balance is correct

### 🔧 Error Handling
1. **Check response format** - always verify `transactions` array exists
2. **Handle null values** - debit/credit can be null
3. **Validate data types** - ensure amounts are numbers
4. **Log errors** - capture error messages for debugging

## Troubleshooting

### Issue: No transactions extracted
**Solutions**:
- Ensure the file is a valid bank statement
- Check if the statement has a clear transaction table
- Try a different file format (PDF vs Image)
- Verify the file is not password-protected

### Issue: Incorrect amounts
**Solutions**:
- Check source document quality
- Verify currency symbols are standard
- Ensure numbers are clearly visible
- Try re-scanning at higher resolution

### Issue: Missing transactions
**Solutions**:
- Check if all pages are included
- Verify the statement is complete
- Look for page breaks or formatting issues
- Try processing individual pages

### Issue: Wrong date format
**Solutions**:
- The system auto-converts to YYYY-MM-DD
- Check if dates are clearly visible in source
- Verify date format is consistent in statement

## Performance

### Processing Times
- **PDF (1-5 pages)**: 2-5 seconds
- **Image (high-res)**: 5-10 seconds
- **Word document**: 2-4 seconds

### Limitations
- **Max file size**: Depends on server configuration
- **Max timeout**: 60 seconds
- **Concurrent requests**: Limited by server resources

## Security Considerations

### Data Privacy
- Files are processed in memory
- No permanent storage of uploaded files
- API responses are not logged
- Use HTTPS in production

### API Key Security
- Store Gemini API key in environment variables
- Never commit API keys to version control
- Rotate keys regularly
- Monitor API usage

## Integration Examples

### Save to Database (PostgreSQL)

```javascript
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function saveTransactions(transactions, metadata) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Insert statement record
    const statementResult = await client.query(
      'INSERT INTO statements (file_name, file_type, transaction_count, created_at) VALUES ($1, $2, $3, $4) RETURNING id',
      [metadata.fileName, metadata.fileType, metadata.transactionCount, metadata.timestamp]
    );
    
    const statementId = statementResult.rows[0].id;
    
    // Insert transactions
    for (const txn of transactions) {
      await client.query(
        'INSERT INTO transactions (statement_id, txn_date, value_date, description, debit, credit, balance) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [statementId, txn.txnDate, txn.valueDate, txn.description, txn.debit, txn.credit, txn.balance]
      );
    }
    
    await client.query('COMMIT');
    console.log(`Saved ${transactions.length} transactions`);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
```

### Export to CSV

```python
import csv

def export_to_csv(transactions: List[Dict], output_file: str):
    """Export transactions to CSV file"""
    
    if not transactions:
        print("No transactions to export")
        return
    
    fieldnames = ['txnDate', 'valueDate', 'description', 'debit', 'credit', 'balance']
    
    with open(output_file, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(transactions)
    
    print(f"Exported {len(transactions)} transactions to {output_file}")

# Usage
data = extract_transactions('statement.pdf')
export_to_csv(data['transactions'], 'transactions.csv')
```

## Future Enhancements

- [ ] Multi-page statement support
- [ ] Batch processing
- [ ] Custom date format configuration
- [ ] Transaction categorization
- [ ] Duplicate detection
- [ ] Multi-currency support
- [ ] Statement validation
- [ ] Historical data comparison

## Support

For issues and questions:
1. Check this documentation
2. Review error messages
3. Test with sample files
4. Check API logs
5. Open GitHub issue

---

**Built with ❤️ using Next.js, Gemini AI, and modern web technologies**
