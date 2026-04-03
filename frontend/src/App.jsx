import React, { useState, useCallback, useMemo } from 'react';
import ReactFlow, { Background, Controls, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import axios from 'axios';

const API_URL = '/api';

function App() {
  const [mdContent, setMdContent] = useState(`# Agent System Example

## Agent: User Interface Agent
Dieser Agent empfängt Benutzeranfragen und leitet sie weiter.

## Agent: Processing Agent
Verarbeitet die Daten und führt Berechnungen durch.
User Interface Agent -> Processing Agent

## Agent: Database Agent
Speichert und lädt Daten aus der Datenbank.
Processing Agent -> Database Agent
`);
  
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [filename, setFilename] = useState('agent_system.md');
  const [savedFiles, setSavedFiles] = useState([]);
  const [statusMessage, setStatusMessage] = useState(null);

  // Parse MD Content and create visualization
  const parseAndVisualize = useCallback(async () => {
    try {
      const response = await axios.post(`${API_URL}/parse`, { content: mdContent });
      const { agents, connections } = response.data;

      // Create nodes from agents
      const newNodes = agents.map((agent, index) => ({
        id: agent.id,
        type: 'default',
        position: { 
          x: 100 + (index % 3) * 250, 
          y: 100 + Math.floor(index / 3) * 200 
        },
        data: { 
          label: (
            <div className="agent-node">
              <div className="name">{agent.name}</div>
              <div className="description">{agent.description?.substring(0, 50)}...</div>
            </div>
          ) 
        },
        style: { 
          background: 'white',
          border: '2px solid #007bff',
          borderRadius: '8px',
          padding: '10px',
          minWidth: '200px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }
      }));

      // Create edges from connections
      const newEdges = connections.map((conn, index) => ({
        id: `edge-${index}`,
        source: conn.source,
        target: conn.target,
        label: conn.label,
        animated: true,
        style: { stroke: '#007bff', strokeWidth: 2 }
      }));

      setNodes(newNodes);
      setEdges(newEdges);
      showStatus('Visualization created successfully!', 'success');
    } catch (error) {
      console.error('Error parsing MD:', error);
      showStatus('Error parsing MD content', 'error');
    }
  }, [mdContent, setNodes, setEdges]);

  // Save MD content to backend
  const saveSetup = useCallback(async () => {
    try {
      const response = await axios.post(`${API_URL}/save`, { 
        filename: filename, 
        content: mdContent 
      });
      showStatus(`Saved to ${response.data.filepath}`, 'success');
      loadFileList();
    } catch (error) {
      console.error('Error saving:', error);
      showStatus('Error saving file', 'error');
    }
  }, [mdContent, filename]);

  // Load list of saved files
  const loadFileList = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/load`);
      setSavedFiles(response.data.files);
    } catch (error) {
      console.error('Error loading file list:', error);
    }
  }, []);

  // Load specific file content
  const loadFile = useCallback(async (file) => {
    try {
      const response = await axios.get(`${API_URL}/load/${file}`);
      setMdContent(response.data.content);
      setFilename(file);
      showStatus(`Loaded ${file}`, 'success');
    } catch (error) {
      console.error('Error loading file:', error);
      showStatus('Error loading file', 'error');
    }
  }, []);

  // Show status message
  const showStatus = (message, type) => {
    setStatusMessage({ message, type });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Load file list on mount
  React.useEffect(() => {
    loadFileList();
  }, [loadFileList]);

  return (
    <div className="app-container">
      <div className="sidebar">
        <h1>🤖 Agent Visualizer</h1>
        
        <div className="input-group">
          <label htmlFor="filename">Filename:</label>
          <input
            id="filename"
            type="text"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            placeholder="agent_system.md"
          />
        </div>

        <h2>Markdown Editor</h2>
        <textarea
          value={mdContent}
          onChange={(e) => setMdContent(e.target.value)}
          placeholder="Enter your agent system markdown here..."
        />

        <button onClick={parseAndVisualize} style={{ marginTop: '10px' }}>
          📊 Visualize
        </button>
        
        <button onClick={saveSetup} className="success">
          💾 Save
        </button>

        {statusMessage && (
          <div className={`status-message ${statusMessage.type}`}>
            {statusMessage.message}
          </div>
        )}

        <h2>Saved Files</h2>
        <ul className="file-list">
          {savedFiles.map((file) => (
            <li key={file} onClick={() => loadFile(file)}>
              📄 {file}
            </li>
          ))}
        </ul>

        <div style={{ marginTop: '20px', fontSize: '12px', color: '#666' }}>
          <h3>Markdown Syntax:</h3>
          <pre style={{ background: '#fff', padding: '10px', borderRadius: '4px', marginTop: '5px' }}>
{`## Agent: Name
Description here...

Source Agent -> Target Agent`}
          </pre>
        </div>
      </div>

      <div className="main-content">
        <div className="visualization-container">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            fitView
          >
            <Background />
            <Controls />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}

export default App;
