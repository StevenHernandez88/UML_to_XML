import { useState, useEffect } from 'react';
import { FileCode, FileText, LayoutGrid as Layout, RotateCcw } from 'lucide-react';
import { UMLDiagram } from './types/uml';
import UMLCanvas from './components/UMLCanvas';
import CodeViewer from './components/CodeViewer';
import {
  transformUMLToDTD,
  generateCollectionElements,
  generatePointerElements
} from './utils/umlToDtd';
import { generateXMLFromDTD } from './utils/dtdToXml';

function App() {
  const [diagram, setDiagram] = useState<UMLDiagram>({ classes: [], relations: [] });
  const [dtdCode, setDtdCode] = useState('');
  const [xmlCode, setXmlCode] = useState('');
  const [activeTab, setActiveTab] = useState<'editor' | 'dtd' | 'xml'>('editor');
  const [canvasKey, setCanvasKey] = useState<number>(0);
  const [exampleData, setExampleData] = useState<UMLDiagram | null>(null);

  // === Cargar ejemplo desde JSON en /public/data/example.json ===
  useEffect(() => {
    const loadExample = async () => {
      try {
        const res = await fetch('../data/example.json');
        if (!res.ok) throw new Error('Error loading example.json');
        const data = await res.json();
        setDiagram(data);
        setExampleData(data);
      } catch (err) {
        console.error('Error loading example:', err);
      }
    };
    loadExample();
  }, []);

  // === Reset Demo ===
  const handleResetDemo = () => {
    if (!exampleData) return;
    setDiagram(JSON.parse(JSON.stringify(exampleData)) as UMLDiagram);
    setDtdCode('');
    setXmlCode('');
    setActiveTab('editor');
    setCanvasKey(prev => prev + 1);
  };

  // === Generar DTD ===
  const handleGenerateDTD = () => {
    if (diagram.classes.length === 0) {
      alert('Please add at least one class to generate DTD');
      return;
    }

    const mainDTD = transformUMLToDTD(diagram);
    const collections = generateCollectionElements(diagram);
    const pointers = generatePointerElements(diagram);
    const fullDTD = [mainDTD, collections, pointers].filter(Boolean).join('\n\n');

    setDtdCode(fullDTD);
    setActiveTab('dtd');
  };

  // === Generar XML ===
  const handleGenerateXML = () => {
    if (!dtdCode) {
      alert('Please generate DTD first');
      return;
    }

    const rootElementName = diagram.classes.length > 0 ? diagram.classes[0].name : 'Root';
    const xml = generateXMLFromDTD(dtdCode, rootElementName);

    setXmlCode(xml);
    setActiveTab('xml');
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* === HEADER === */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div className="px-6 py-4">
          <h1 className="text-2xl font-bold">UML to DTD to XML Transformer</h1>
          <p className="text-blue-100 text-sm mt-1">
            Demo auto-loaded from JSON — includes inheritance, multiplicity & collections
          </p>
        </div>

        {/* === NAV BAR === */}
        <nav className="flex border-t border-blue-700">
          <button
            onClick={() => setActiveTab('editor')}
            className={`flex items-center gap-2 px-6 py-3 transition-colors ${
              activeTab === 'editor'
                ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                : 'text-blue-100 hover:bg-blue-700'
            }`}
          >
            <Layout size={20} />
            UML Editor
          </button>

          <button
            onClick={() => setActiveTab('dtd')}
            className={`flex items-center gap-2 px-6 py-3 transition-colors ${
              activeTab === 'dtd'
                ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                : 'text-blue-100 hover:bg-blue-700'
            }`}
          >
            <FileCode size={20} />
            DTD Output
          </button>

          <button
            onClick={() => setActiveTab('xml')}
            className={`flex items-center gap-2 px-6 py-3 transition-colors ${
              activeTab === 'xml'
                ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                : 'text-blue-100 hover:bg-blue-700'
            }`}
          >
            <FileText size={20} />
            XML Output
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-2 px-6">
            <button
              onClick={handleResetDemo}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors text-sm flex items-center gap-1"
            >
              <RotateCcw size={16} /> Reset Demo
            </button>
            <button
              onClick={handleGenerateDTD}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm font-semibold"
            >
              Generate DTD
            </button>
            <button
              onClick={handleGenerateXML}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors text-sm font-semibold"
            >
              Generate XML
            </button>
          </div>
        </nav>
      </header>

      {/* === MAIN === */}
      <main className="flex-1 overflow-hidden">
        {activeTab === 'editor' && (
          <UMLCanvas
            key={canvasKey}
            diagram={diagram}
            onDiagramChange={setDiagram}
          />
        )}
        {activeTab === 'dtd' && (
          <CodeViewer title="DTD Output" code={dtdCode} filename="schema.dtd" />
        )}
        {activeTab === 'xml' && (
          <CodeViewer title="XML Instance" code={xmlCode} filename="instance.xml" />
        )}
      </main>

      {/* === FOOTER === */}
      <footer className="bg-gray-800 text-gray-400 px-6 py-3 text-sm">
        <div className="flex items-center justify-between">
          <div>
            Based on transformation rules from <strong>“Transformación del Modelo Relacional en UML a XML”</strong>
          </div>
          <div>
            Classes: {diagram.classes.length} | Relations: {diagram.relations.length}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;