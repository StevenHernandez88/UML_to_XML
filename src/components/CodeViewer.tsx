import { Download } from 'lucide-react';

interface CodeViewerProps {
  title: string;
  code: string;
  filename: string;
}

export default function CodeViewer({ title, code, filename }: CodeViewerProps) {
  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-800 text-white">
        <h3 className="font-semibold">{title}</h3>
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-3 py-1 bg-blue-600 rounded hover:bg-blue-700 transition-colors text-sm"
        >
          <Download size={16} />
          Download
        </button>
      </div>
      <div className="flex-1 overflow-auto bg-gray-900">
        <pre className="p-4 text-sm text-gray-100 font-mono">
          {code || 'Generate DTD or XML to see output here...'}
        </pre>
      </div>
    </div>
  );
}
