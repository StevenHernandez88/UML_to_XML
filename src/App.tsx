import { useState } from 'react';
import { FileCode, FileText, LayoutGrid as Layout } from 'lucide-react';
import { UMLDiagram } from './types/uml';
import UMLCanvas from './components/UMLCanvas';
import CodeViewer from './components/CodeViewer';
import { transformUMLToDTD, generateCollectionElements, generatePointerElements } from './utils/umlToDtd';
import { generateXMLFromDTD } from './utils/dtdToXml';

function App() {
  const [diagram, setDiagram] = useState<UMLDiagram>({
    classes: [],
    relations: []
  });

  const [dtdCode, setDtdCode] = useState('');
  const [xmlCode, setXmlCode] = useState('');
  const [activeTab, setActiveTab] = useState<'editor' | 'dtd' | 'xml'>('editor');

  const handleGenerateDTD = () => {
    if (diagram.classes.length === 0) {
      alert('Please add at least one class to generate DTD');
      return;
    }

    const mainDTD = transformUMLToDTD(diagram);
    const collections = generateCollectionElements(diagram);
    const pointers = generatePointerElements(diagram);

    const fullDTD = [mainDTD, collections, pointers]
      .filter(Boolean)
      .join('\n\n');

    setDtdCode(fullDTD);
    setActiveTab('dtd');
  };

  const handleGenerateXML = () => {
    if (!dtdCode) {
      alert('Please generate DTD first');
      return;
    }

    const rootElementName = diagram.classes.length > 0
      ? diagram.classes[0].name
      : 'Root';

    const xml = generateXMLFromDTD(dtdCode, rootElementName);
    setXmlCode(xml);
    setActiveTab('xml');
  };

  const loadExample = () => {
    const exampleDiagram: UMLDiagram = {
      classes: [
        {
          id: 'class-1',
          name: 'Person',
          attributes: [
            { id: 'attr-1', name: 'name', type: 'String' },
            { id: 'attr-2', name: 'age', type: 'Integer' }
          ],
          isAbstract: false,
          x: 100,
          y: 100
        },
        {
          id: 'class-2',
          name: 'Address',
          attributes: [
            { id: 'attr-3', name: 'street', type: 'String' },
            { id: 'attr-4', name: 'city', type: 'String' }
          ],
          isAbstract: false,
          x: 400,
          y: 100
        },
        {
          id: 'class-3',
          name: 'Phone',
          attributes: [
            { id: 'attr-5', name: 'number', type: 'String' }
          ],
          isAbstract: false,
          x: 250,
          y: 300
        }
      ],
      relations: [
        {
          id: 'rel-1',
          sourceId: 'class-1',
          targetId: 'class-2',
          multiplicity: '1',
          type: 'association'
        },
        {
          id: 'rel-2',
          sourceId: 'class-1',
          targetId: 'class-3',
          multiplicity: '1..*',
          type: 'association'
        }
      ]
    };

    setDiagram(exampleDiagram);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <header className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div className="px-6 py-4">
          <h1 className="text-2xl font-bold">UML to DTD to XML Transformer</h1>
          <p className="text-blue-100 text-sm mt-1">
            Design UML diagrams and automatically generate DTD and XML documents
          </p>
        </div>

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
              onClick={loadExample}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors text-sm"
            >
              Load Example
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

      <main className="flex-1 overflow-hidden">
        {activeTab === 'editor' && (
          <UMLCanvas diagram={diagram} onDiagramChange={setDiagram} />
        )}

        {activeTab === 'dtd' && (
          <CodeViewer
            title="DTD Output"
            code={dtdCode}
            filename="schema.dtd"
          />
        )}

        {activeTab === 'xml' && (
          <CodeViewer
            title="XML Instance"
            code={xmlCode}
            filename="instance.xml"
          />
        )}
      </main>

      <footer className="bg-gray-800 text-gray-400 px-6 py-3 text-sm">
        <div className="flex items-center justify-between">
          <div>
            Based on transformation rules from "Transformación del Modelo Relacional en UML a XML"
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
