from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import json
import re

app = Flask(__name__, static_folder='../frontend/build', static_url_path='')
CORS(app)

# Speicherverzeichnis für MD-Dateien
DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
os.makedirs(DATA_DIR, exist_ok=True)

def parse_md_agents(content):
    """Parses eine Markdown-Datei und extrahiert Agenten und ihre Beziehungen."""
    agents = []
    connections = []
    
    # Finde alle Agenten-Definitionen (z.B. ## Agent: Name oder # Agent Name)
    agent_pattern = r'^#+\s*[Aa]gent[:\s]+(.+)$'
    connection_pattern = r'(.*?)\s*->\s*(.*)'
    
    lines = content.split('\n')
    current_agent = None
    
    for line in lines:
        line = line.strip()
        
        # Prüfe auf Agentendefinition
        agent_match = re.match(agent_pattern, line, re.MULTILINE)
        if agent_match:
            agent_name = agent_match.group(1).strip()
            current_agent = {
                'id': agent_name.replace(' ', '_').lower(),
                'name': agent_name,
                'type': 'agent',
                'description': ''
            }
            agents.append(current_agent)
            continue
        
        # Prüfe auf Verbindungen
        conn_match = re.match(connection_pattern, line)
        if conn_match and current_agent:
            target = conn_match.group(2).strip()
            connections.append({
                'source': current_agent['id'],
                'target': target.replace(' ', '_').lower(),
                'label': conn_match.group(1).strip()
            })
        
        # Füge Beschreibung hinzu
        if current_agent and line and not line.startswith('#'):
            if current_agent['description']:
                current_agent['description'] += '\n' + line
            else:
                current_agent['description'] = line
    
    return {'agents': agents, 'connections': connections}

@app.route('/')
def serve():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/api/parse', methods=['POST'])
def parse_md():
    """Parses hochgeladene MD-Datei."""
    try:
        data = request.get_json()
        content = data.get('content', '')
        result = parse_md_agents(content)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/api/save', methods=['POST'])
def save_setup():
    """Speichert ein Agentensystem als MD-Datei."""
    try:
        data = request.get_json()
        filename = data.get('filename', 'agent_system.md')
        content = data.get('content', '')
        
        if not filename.endswith('.md'):
            filename += '.md'
        
        filepath = os.path.join(DATA_DIR, filename)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        
        return jsonify({'success': True, 'filepath': filepath})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/api/load', methods=['GET'])
def load_setups():
    """Lädt alle gespeicherten MD-Setups."""
    try:
        files = [f for f in os.listdir(DATA_DIR) if f.endswith('.md')]
        return jsonify({'files': files})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/api/load/<filename>', methods=['GET'])
def load_file(filename):
    """Lädt den Inhalt einer spezifischen MD-Datei."""
    try:
        filepath = os.path.join(DATA_DIR, filename)
        if not os.path.exists(filepath):
            return jsonify({'error': 'File not found'}), 404
        
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        return jsonify({'content': content})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=False, port=5000)
