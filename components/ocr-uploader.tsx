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
    Sparkles
} from "lucide-react";

interface OCRResult {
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
        aiProcessed?: boolean; // Whether AI enhancement was used
    };
    error?: string;
}

export default function OCRUploader() {
    const [file, setFile] = useState<File | null>(null);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<OCRResult | null>(null);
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
        }, 200);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('/api/ocr', {
                method: 'POST',
                body: formData,
            });

            const data: OCRResult = await response.json();

            clearInterval(progressInterval);
            setProgress(100);
            setResult(data);
        } catch (error) {
            clearInterval(progressInterval);
            setResult({
                success: false,
                data: null,
                metadata: {
                    fileName: file.name,
                    fileType: file.type,
                    fileSize: file.size,
                    processingTime: 0,
                    timestamp: new Date().toISOString(),
                },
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
        link.download = `ocr-result-${Date.now()}.json`;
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

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950 p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header */}
                <div className="text-center space-y-4 animate-fade-in">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-100 dark:bg-indigo-950 rounded-full">
                        <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                            Production-Grade OCR System
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                        Document Intelligence
                    </h1>
                    <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                        Extract text from any document with AI-powered OCR. Upload images, PDFs, or Word documents and get structured JSON responses.
                    </p>
                </div>

                {/* Upload Area */}
                <Card className="border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-indigo-400 dark:hover:border-indigo-600 transition-all duration-300 shadow-xl">
                    <CardContent className="p-8">
                        <div
                            {...getRootProps()}
                            className={`cursor-pointer transition-all duration-300 ${isDragActive ? 'scale-105' : 'scale-100'
                                }`}
                        >
                            <input {...getInputProps()} />
                            <div className="flex flex-col items-center justify-center space-y-4 py-12">
                                <div className={`p-6 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-950 dark:to-purple-950 transition-transform duration-300 ${isDragActive ? 'scale-110 rotate-6' : 'scale-100'
                                    }`}>
                                    <Upload className="w-12 h-12 text-indigo-600 dark:text-indigo-400" />
                                </div>
                                <div className="text-center">
                                    <p className="text-xl font-semibold text-gray-700 dark:text-gray-300">
                                        {isDragActive ? 'Drop your file here' : 'Drag & drop your file here'}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                                        or click to browse
                                    </p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-4">
                                        Supports: Images (PNG, JPG, JPEG, WebP), PDF, Word (DOC, DOCX)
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
                                        className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                                    >
                                        {processing ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Processing...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="w-4 h-4 mr-2" />
                                                Extract Text
                                            </>
                                        )}
                                    </Button>
                                </div>

                                {/* Progress Bar */}
                                {processing && (
                                    <div className="mt-4 space-y-2 animate-fade-in">
                                        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                                            <span>Processing document...</span>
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
                    <div className="grid md:grid-cols-2 gap-6 animate-fade-in">
                        {/* Status Card */}
                        <Card className="shadow-xl">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    {result.success ? (
                                        <>
                                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                                            Processing Complete
                                        </>
                                    ) : (
                                        <>
                                            <XCircle className="w-5 h-5 text-red-500" />
                                            Processing Failed
                                        </>
                                    )}
                                </CardTitle>
                                <CardDescription>
                                    {result.success ? 'Text extracted successfully' : 'An error occurred during processing'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">File Name:</span>
                                        <span className="font-medium">{result.metadata.fileName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">File Size:</span>
                                        <span className="font-medium">{formatFileSize(result.metadata.fileSize)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Processing Time:</span>
                                        <span className="font-medium">{result.metadata.processingTime}ms</span>
                                    </div>
                                    {result.data?.confidence && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600 dark:text-gray-400">Confidence:</span>
                                            <span className="font-medium">{result.data.confidence.toFixed(2)}%</span>
                                        </div>
                                    )}
                                    {result.metadata.pages && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600 dark:text-gray-400">Pages:</span>
                                            <span className="font-medium">{result.metadata.pages}</span>
                                        </div>
                                    )}
                                    {result.metadata.aiProcessed !== undefined && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600 dark:text-gray-400">AI Enhanced:</span>
                                            <span className="font-medium flex items-center gap-1">
                                                {result.metadata.aiProcessed ? (
                                                    <>
                                                        <Sparkles className="w-3 h-3 text-indigo-500" />
                                                        Yes
                                                    </>
                                                ) : 'No'}
                                            </span>
                                        </div>
                                    )}
                                </div>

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

                        {/* Extracted Text */}
                        <Card className="shadow-xl">
                            <CardHeader>
                                <CardTitle>Extracted Text</CardTitle>
                                <CardDescription>
                                    {result.data ? 'Raw text content from the document' : 'No text found in the document'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 max-h-96 overflow-y-auto">
                                    <pre className="text-sm whitespace-pre-wrap font-mono text-gray-800 dark:text-gray-200">
                                        {result.data?.text || 'null'}
                                    </pre>
                                </div>
                            </CardContent>
                        </Card>

                        {/* AI-Enhanced Data */}
                        {result.data?.aiEnhanced && (
                            <Card className="md:col-span-2 shadow-xl border-2 border-indigo-200 dark:border-indigo-800">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Sparkles className="w-5 h-5 text-indigo-500" />
                                        AI-Enhanced Structured Data
                                    </CardTitle>
                                    <CardDescription>
                                        Intelligent extraction powered by Gemini AI - structured and ready to use
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950 dark:to-purple-950 rounded-lg p-4 max-h-96 overflow-y-auto border border-indigo-200 dark:border-indigo-800">
                                        <pre className="text-sm font-mono text-indigo-900 dark:text-indigo-100">
                                            {JSON.stringify(result.data.aiEnhanced, null, 2)}
                                        </pre>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* JSON Response */}
                        <Card className="md:col-span-2 shadow-xl">
                            <CardHeader>
                                <CardTitle>Complete JSON Response</CardTitle>
                                <CardDescription>Full structured response with metadata</CardDescription>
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
