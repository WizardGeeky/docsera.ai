"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
    Upload,
    FileText,
    Image as ImageIcon,
    File,
    CheckCircle2,
    XCircle,
    Loader2,
    Download,
    Copy,
    ArrowLeft,
    Receipt,
    TrendingUp,
    TrendingDown,
    DollarSign
} from "lucide-react";
import Link from "next/link";

interface Transaction {
    txnDate: string;
    valueDate: string;
    description: string;
    debit: number | null;
    credit: number | null;
    balance: number;
}

interface ExtractionResult {
    transactions: Transaction[];
    _metadata?: {
        fileName: string;
        fileType: string;
        fileSize: number;
        transactionCount: number;
        processingTime: string;
        timestamp: string;
    };
    error?: string;
}

export default function BankStatementExtractor() {
    const [file, setFile] = useState<File | null>(null);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<ExtractionResult | null>(null);
    const [copied, setCopied] = useState(false);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
            setResult(null);
            setProgress(0);
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
            'application/pdf': ['.pdf'],
            'application/msword': ['.doc'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
        },
        maxFiles: 1,
    });

    const processFile = async () => {
        if (!file) return;

        setProcessing(true);
        setProgress(0);
        setResult(null);

        // Simulate progress
        const progressInterval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 90) {
                    clearInterval(progressInterval);
                    return 90;
                }
                return prev + 10;
            });
        }, 300);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('/api/extract', {
                method: 'POST',
                body: formData,
            });

            const data: ExtractionResult = await response.json();

            clearInterval(progressInterval);
            setProgress(100);
            setResult(data);
        } catch (error) {
            clearInterval(progressInterval);
            setResult({
                transactions: [],
                error: error instanceof Error ? error.message : 'Failed to process file',
            });
        } finally {
            setProcessing(false);
        }
    };

    const downloadJSON = () => {
        if (!result) return;

        const dataStr = JSON.stringify(result, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `transactions-${Date.now()}.json`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const copyToClipboard = () => {
        if (!result) return;

        navigator.clipboard.writeText(JSON.stringify(result, null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const getFileIcon = (fileType: string) => {
        if (fileType.startsWith('image/')) return <ImageIcon className="w-8 h-8" />;
        if (fileType === 'application/pdf') return <FileText className="w-8 h-8" />;
        return <File className="w-8 h-8" />;
    };

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const formatCurrency = (amount: number | null) => {
        if (amount === null) return '-';
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
        }).format(amount);
    };

    const calculateSummary = () => {
        if (!result || !result.transactions || result.transactions.length === 0) return null;

        const totalDebit = result.transactions.reduce((sum, txn) => sum + (txn.debit || 0), 0);
        const totalCredit = result.transactions.reduce((sum, txn) => sum + (txn.credit || 0), 0);
        const openingBalance = result.transactions[0]?.balance || 0;
        const closingBalance = result.transactions[result.transactions.length - 1]?.balance || 0;

        return { totalDebit, totalCredit, openingBalance, closingBalance };
    };

    const summary = calculateSummary();

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950 p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="text-center space-y-4 animate-fade-in">
                    <Link href="/" className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors mb-4">
                        <ArrowLeft className="w-4 h-4" />
                        Back to General OCR
                    </Link>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-950 rounded-full">
                        <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                            Bank Statement Extractor
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-400 dark:to-teal-400 bg-clip-text text-transparent">
                        Transaction Extraction
                    </h1>
                    <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                        Upload your bank statement and get structured transaction data in JSON format. Powered by Gemini AI.
                    </p>
                </div>

                {/* Upload Area */}
                <Card className="border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all duration-300 shadow-xl">
                    <CardContent className="p-8">
                        <div
                            {...getRootProps()}
                            className={`cursor-pointer transition-all duration-300 ${isDragActive ? 'scale-105' : 'scale-100'
                                }`}
                        >
                            <input {...getInputProps()} />
                            <div className="flex flex-col items-center justify-center space-y-4 py-12">
                                <div className={`p-6 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-950 dark:to-teal-950 transition-transform duration-300 ${isDragActive ? 'scale-110 rotate-6' : 'scale-100'
                                    }`}>
                                    <Upload className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div className="text-center">
                                    <p className="text-xl font-semibold text-gray-700 dark:text-gray-300">
                                        {isDragActive ? 'Drop your bank statement here' : 'Upload Bank Statement'}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                                        Drag & drop or click to browse
                                    </p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-4">
                                        Supports: PDF, Images (PNG, JPG, JPEG), Word (DOC, DOCX)
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Selected File */}
                        {file && (
                            <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 animate-fade-in">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-white dark:bg-gray-900 rounded-lg">
                                            {getFileIcon(file.type)}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900 dark:text-gray-100">{file.name}</p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                {formatFileSize(file.size)} • {file.type}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={processFile}
                                        disabled={processing}
                                        size="lg"
                                        className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                                    >
                                        {processing ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Extracting...
                                            </>
                                        ) : (
                                            <>
                                                <Receipt className="w-4 h-4 mr-2" />
                                                Extract Transactions
                                            </>
                                        )}
                                    </Button>
                                </div>

                                {/* Progress Bar */}
                                {processing && (
                                    <div className="mt-4 space-y-2 animate-fade-in">
                                        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                                            <span>Processing bank statement...</span>
                                            <span>{progress}%</span>
                                        </div>
                                        <Progress value={progress} className="h-2" />
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Results */}
                {result && (
                    <div className="space-y-6 animate-fade-in">
                        {/* Summary Cards */}
                        {summary && !result.error && (
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800">
                                    <CardContent className="p-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">Total Transactions</p>
                                                <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                                                    {result.transactions.length}
                                                </p>
                                            </div>
                                            <Receipt className="w-8 h-8 text-blue-500" />
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900 border-red-200 dark:border-red-800">
                                    <CardContent className="p-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-red-600 dark:text-red-400 font-medium">Total Debits</p>
                                                <p className="text-2xl font-bold text-red-900 dark:text-red-100 mt-1">
                                                    {formatCurrency(summary.totalDebit)}
                                                </p>
                                            </div>
                                            <TrendingDown className="w-8 h-8 text-red-500" />
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
                                    <CardContent className="p-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-green-600 dark:text-green-400 font-medium">Total Credits</p>
                                                <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-1">
                                                    {formatCurrency(summary.totalCredit)}
                                                </p>
                                            </div>
                                            <TrendingUp className="w-8 h-8 text-green-500" />
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
                                    <CardContent className="p-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-purple-600 dark:text-purple-400 font-medium">Closing Balance</p>
                                                <p className="text-2xl font-bold text-purple-900 dark:text-purple-100 mt-1">
                                                    {formatCurrency(summary.closingBalance)}
                                                </p>
                                            </div>
                                            <DollarSign className="w-8 h-8 text-purple-500" />
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {/* Status Card */}
                        <Card className="shadow-xl">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    {result.error ? (
                                        <>
                                            <XCircle className="w-5 h-5 text-red-500" />
                                            Extraction Failed
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                                            Extraction Complete
                                        </>
                                    )}
                                </CardTitle>
                                <CardDescription>
                                    {result.error ? 'An error occurred during processing' : 'Transactions extracted successfully'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {result._metadata && (
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                                        <div>
                                            <span className="text-gray-600 dark:text-gray-400">File Name:</span>
                                            <p className="font-medium truncate">{result._metadata.fileName}</p>
                                        </div>
                                        <div>
                                            <span className="text-gray-600 dark:text-gray-400">File Size:</span>
                                            <p className="font-medium">{formatFileSize(result._metadata.fileSize)}</p>
                                        </div>
                                        <div>
                                            <span className="text-gray-600 dark:text-gray-400">Processing Time:</span>
                                            <p className="font-medium">{result._metadata.processingTime}</p>
                                        </div>
                                        <div>
                                            <span className="text-gray-600 dark:text-gray-400">Transactions Found:</span>
                                            <p className="font-medium">{result._metadata.transactionCount}</p>
                                        </div>
                                        <div className="col-span-2">
                                            <span className="text-gray-600 dark:text-gray-400">Processed At:</span>
                                            <p className="font-medium">{new Date(result._metadata.timestamp).toLocaleString()}</p>
                                        </div>
                                    </div>
                                )}

                                {result.error && (
                                    <div className="p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
                                        <p className="text-sm text-red-700 dark:text-red-300">{result.error}</p>
                                    </div>
                                )}

                                <div className="flex gap-2 pt-4">
                                    <Button onClick={downloadJSON} variant="outline" className="flex-1">
                                        <Download className="w-4 h-4 mr-2" />
                                        Download JSON
                                    </Button>
                                    <Button onClick={copyToClipboard} variant="outline" className="flex-1">
                                        <Copy className="w-4 h-4 mr-2" />
                                        {copied ? 'Copied!' : 'Copy JSON'}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Transactions Table */}
                        {!result.error && result.transactions && result.transactions.length > 0 && (
                            <Card className="shadow-xl">
                                <CardHeader>
                                    <CardTitle>Extracted Transactions</CardTitle>
                                    <CardDescription>
                                        {result.transactions.length} transaction(s) found in the statement
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b border-gray-200 dark:border-gray-700">
                                                    <th className="text-left p-3 font-semibold text-gray-700 dark:text-gray-300">Date</th>
                                                    <th className="text-left p-3 font-semibold text-gray-700 dark:text-gray-300">Description</th>
                                                    <th className="text-right p-3 font-semibold text-gray-700 dark:text-gray-300">Debit</th>
                                                    <th className="text-right p-3 font-semibold text-gray-700 dark:text-gray-300">Credit</th>
                                                    <th className="text-right p-3 font-semibold text-gray-700 dark:text-gray-300">Balance</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {result.transactions.map((txn, index) => (
                                                    <tr key={index} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                                        <td className="p-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                                                            {txn.txnDate}
                                                        </td>
                                                        <td className="p-3 text-gray-900 dark:text-gray-100 max-w-md truncate">
                                                            {txn.description}
                                                        </td>
                                                        <td className="p-3 text-right text-red-600 dark:text-red-400 font-medium">
                                                            {txn.debit ? formatCurrency(txn.debit) : '-'}
                                                        </td>
                                                        <td className="p-3 text-right text-green-600 dark:text-green-400 font-medium">
                                                            {txn.credit ? formatCurrency(txn.credit) : '-'}
                                                        </td>
                                                        <td className="p-3 text-right text-gray-900 dark:text-gray-100 font-semibold">
                                                            {formatCurrency(txn.balance)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* JSON Response */}
                        <Card className="shadow-xl">
                            <CardHeader>
                                <CardTitle>Complete JSON Response</CardTitle>
                                <CardDescription>Raw JSON data ready for integration</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="bg-gray-900 dark:bg-black rounded-lg p-4 max-h-96 overflow-y-auto">
                                    <pre className="text-sm text-green-400 font-mono">
                                        {JSON.stringify(result, null, 2)}
                                    </pre>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </div>
    );
}
