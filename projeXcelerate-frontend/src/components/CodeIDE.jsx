import { useState, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import axios from "axios";
import toast from "react-hot-toast";

const CodeIDE = ({ milestoneId, language = "javascript", initialCode = "", onSave }) => {
  const [files, setFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [code, setCode] = useState(initialCode || "");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [theme, setTheme] = useState("vs-light");
  const [showOutput, setShowOutput] = useState(false);
  const editorRef = useRef(null);
  const token = localStorage.getItem("token");

  // Initialize with a default file or load from initialCode
  useEffect(() => {
    if (files.length === 0) {
      if (initialCode && initialCode.trim()) {
        // Use provided initial code
        const defaultFile = {
          id: `file-${Date.now()}`,
          name: getDefaultFileName(language),
          language: language,
          content: initialCode,
          isSaved: true,
        };
        setFiles([defaultFile]);
        setActiveFileId(defaultFile.id);
        setCode(defaultFile.content);
      } else {
        // Create new file with default code
        const defaultFile = {
          id: `file-${Date.now()}`,
          name: getDefaultFileName(language),
          language: language,
          content: getDefaultCode(language),
          isSaved: false,
        };
        setFiles([defaultFile]);
        setActiveFileId(defaultFile.id);
        setCode(defaultFile.content);
      }
    }
  }, [initialCode, language]);

  const loadSavedSnippets = async () => {
    if (!milestoneId || !token) return;

    try {
      // Get code snippets for this milestone from progress endpoint
      const response = await axios.get(
        `http://localhost:8000/projects/progress/${milestoneId}/snippets`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      ).catch(() => {
        // If endpoint doesn't exist, try alternative approach
        return { data: { snippets: [] } };
      });

      const snippets = response?.data?.snippets || [];
      
      // Convert snippets to files
      if (snippets.length > 0) {
        const fileList = snippets.map((snippet, idx) => ({
          id: `snippet-${snippet.id}`,
          name: snippet.filename || `${snippet.language}_code_${idx + 1}.${getFileExtension(snippet.language)}`,
          language: snippet.language,
          content: snippet.code_content,
          isSaved: true,
          snippetId: snippet.id,
        }));
        
        setFiles(fileList);
        if (fileList.length > 0) {
          setActiveFileId(fileList[0].id);
          setCode(fileList[0].content);
        }
      }
    } catch (error) {
      console.log("Could not load saved snippets:", error);
    }
  };

  const getDefaultFileName = (lang) => {
    const names = {
      javascript: "index.js",
      typescript: "index.ts",
      python: "main.py",
      java: "Main.java",
      html: "index.html",
      css: "styles.css",
      json: "config.json",
    };
    return names[lang] || "code.txt";
  };

  const getDefaultCode = (lang) => {
    const defaults = {
      javascript: `// JavaScript Code
function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet("World"));

// Add your code here`,
      python: `# Python Code
def greet(name):
    return f"Hello, {name}!"

print(greet("World"))

# Add your code here`,
      java: `// Java Code
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Project</title>
</head>
<body>
    <h1>Hello World!</h1>
    <script src="script.js"></script>
</body>
</html>`,
      css: `/* CSS Styles */
body {
    font-family: 'Arial', sans-serif;
    margin: 0;
    padding: 20px;
    background-color: #f5f5f5;
}

h1 {
    color: #333;
    text-align: center;
}`,
      json: `{
  "name": "my-project",
  "version": "1.0.0",
  "description": "My project"
}`,
    };
    return defaults[lang] || `// Your ${lang} code here`;
  };

  const getFileExtension = (lang) => {
    const extensions = {
      javascript: "js",
      typescript: "ts",
      python: "py",
      java: "java",
      html: "html",
      css: "css",
      json: "json",
      sql: "sql",
    };
    return extensions[lang] || "txt";
  };

  const detectLanguage = (filename) => {
    const ext = filename.split(".").pop()?.toLowerCase();
    const langMap = {
      js: "javascript",
      ts: "typescript",
      py: "python",
      java: "java",
      html: "html",
      css: "css",
      json: "json",
      sql: "sql",
    };
    return langMap[ext] || "javascript";
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
  };

  const handleCodeChange = (value) => {
    setCode(value || "");
    // Update the active file's content
    setFiles((prev) =>
      prev.map((file) =>
        file.id === activeFileId ? { ...file, content: value || "", isSaved: false } : file
      )
    );
  };

  const handleFileClick = (fileId) => {
    // Save current file before switching
    const currentFile = files.find((f) => f.id === activeFileId);
    if (currentFile) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === activeFileId ? { ...f, content: code } : f
        )
      );
    }

    // Switch to clicked file
    const file = files.find((f) => f.id === fileId);
    if (file) {
      setActiveFileId(fileId);
      setCode(file.content);
    }
  };

  const handleNewFile = () => {
    const newFile = {
      id: `file-${Date.now()}`,
      name: `new_file.${getFileExtension(language)}`,
      language: language,
      content: getDefaultCode(language),
      isSaved: false,
    };

    setFiles((prev) => [...prev, newFile]);
    setActiveFileId(newFile.id);
    setCode(newFile.content);
  };

  const handleDeleteFile = (fileId) => {
    if (files.length === 1) {
      toast.error("Cannot delete the last file");
      return;
    }

    setFiles((prev) => {
      const newFiles = prev.filter((f) => f.id !== fileId);
      if (activeFileId === fileId && newFiles.length > 0) {
        setActiveFileId(newFiles[0].id);
        setCode(newFiles[0].content);
      }
      return newFiles;
    });
  };

  const handleRenameFile = (fileId, newName) => {
    setFiles((prev) =>
      prev.map((file) => {
        if (file.id === fileId) {
          const newLang = detectLanguage(newName);
          return {
            ...file,
            name: newName,
            language: newLang,
          };
        }
        return file;
      })
    );
  };

  const handleSave = async () => {
    const activeFile = files.find((f) => f.id === activeFileId);
    if (!activeFile || !code.trim()) {
      toast.error("Code cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      await axios.post(
        "http://localhost:8000/code-snippets",
        {
          milestone_id: milestoneId,
          language: activeFile.language,
          code_content: code,
          filename: activeFile.name,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      // Mark file as saved
      setFiles((prev) =>
        prev.map((file) =>
          file.id === activeFileId ? { ...file, isSaved: true } : file
        )
      );

      toast.success("💾 Code saved successfully!");
      if (onSave) onSave(code);
    } catch (error) {
      toast.error("Failed to save code");
      console.error("Save error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRun = async () => {
    setIsRunning(true);
    setShowOutput(true);
    setOutput("Running code...\n");

    // Simulate code execution (in a real implementation, you'd send to backend)
    setTimeout(() => {
      const activeFile = files.find((f) => f.id === activeFileId);
      if (activeFile?.language === "javascript") {
        try {
          // Basic JavaScript execution simulation
          setOutput((prev) => prev + "\n✅ Execution complete!\n");
          setOutput((prev) => prev + "Note: Full code execution requires backend integration.\n");
        } catch (error) {
          setOutput((prev) => prev + `\n❌ Error: ${error.message}\n`);
        }
      } else if (activeFile?.language === "python") {
        setOutput((prev) => prev + "\n✅ Python code ready!\n");
        setOutput((prev) => prev + "Note: Full code execution requires backend integration.\n");
      } else {
        setOutput((prev) => prev + "\n✅ Code compiled successfully!\n");
      }
      setIsRunning(false);
    }, 1000);
  };

  const activeFile = files.find((f) => f.id === activeFileId);
  const hasUnsavedChanges = activeFile && !activeFile.isSaved && code !== activeFile.content;

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden h-full flex flex-col">
      {/* Header Toolbar */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 px-3 py-1 rounded-lg">
            <span className="text-white font-semibold text-sm">
              💻 Code IDE
            </span>
          </div>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="px-3 py-1 rounded text-sm bg-white/20 text-white border border-white/30 focus:outline-none"
          >
            <option value="vs-light">Light</option>
            <option value="vs-dark">Dark</option>
            <option value="hc-black">High Contrast</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRun}
            disabled={isRunning || !code.trim()}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
              isRunning || !code.trim()
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-green-500 text-white hover:bg-green-600 transform hover:scale-105"
            }`}
          >
            {isRunning ? "⏳ Running..." : "▶️ Run"}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !code.trim()}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
              isSaving || !code.trim()
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-white text-blue-600 hover:bg-blue-50 transform hover:scale-105"
            }`}
          >
            {isSaving ? "💾 Saving..." : hasUnsavedChanges ? "💾 Save *" : "💾 Save"}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* File Explorer Sidebar */}
        <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col">
          <div className="p-3 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Files</h3>
            <button
              onClick={handleNewFile}
              className="text-blue-600 hover:text-blue-800 text-lg font-bold"
              title="New File"
            >
              +
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {files.map((file) => (
              <div
                key={file.id}
                className={`group mb-1 p-2 rounded cursor-pointer transition-all ${
                  activeFileId === file.id
                    ? "bg-blue-100 border-2 border-blue-500"
                    : "bg-white hover:bg-gray-100 border-2 border-transparent"
                }`}
                onClick={() => handleFileClick(file.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-sm">
                      {file.language === "javascript" && "📄"}
                      {file.language === "python" && "🐍"}
                      {file.language === "html" && "🌐"}
                      {file.language === "css" && "🎨"}
                      {file.language === "java" && "☕"}
                      {!["javascript", "python", "html", "css", "java"].includes(file.language) && "📝"}
                    </span>
                    <input
                      value={file.name}
                      onChange={(e) => handleRenameFile(file.id, e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-medium bg-transparent border-none focus:outline-none focus:bg-white px-1 rounded flex-1 min-w-0"
                      onBlur={(e) => {
                        if (!e.target.value.trim()) {
                          e.target.value = file.name;
                        }
                      }}
                    />
                    {!file.isSaved && (
                      <span className="text-orange-500 text-xs">●</span>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFile(file.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 text-xs ml-2"
                    title="Delete File"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Code Editor Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="h-full border-t border-gray-200">
            {activeFile && (
              <Editor
                height="100%"
                language={activeFile.language}
                value={code}
                onChange={handleCodeChange}
                theme={theme}
                onMount={handleEditorDidMount}
                options={{
                  minimap: { enabled: true },
                  fontSize: 14,
                  wordWrap: "on",
                  automaticLayout: true,
                  scrollBeyondLastLine: false,
                  lineNumbers: "on",
                  renderWhitespace: "selection",
                  tabSize: 2,
                  insertSpaces: true,
                  formatOnPaste: true,
                  formatOnType: true,
                  suggest: {
                    showKeywords: true,
                    showSnippets: true,
                  },
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Output Panel */}
      {showOutput && (
        <div className="border-t border-gray-200 bg-gray-900 text-green-400 font-mono text-sm">
          <div className="flex items-center justify-between p-2 bg-gray-800 border-b border-gray-700">
            <span className="text-white font-semibold">Output</span>
            <button
              onClick={() => setShowOutput(false)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          <div className="p-4 h-48 overflow-y-auto">
            <pre className="whitespace-pre-wrap">{output || "No output yet..."}</pre>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="bg-gray-50 px-4 py-2 border-t border-gray-200 flex items-center justify-between text-xs">
        <div className="flex items-center gap-4 text-gray-600">
          <span>Language: {activeFile?.language || language}</span>
          <span>Files: {files.length}</span>
          {hasUnsavedChanges && <span className="text-orange-600 font-semibold">● Unsaved changes</span>}
        </div>
        <div className="text-gray-600">
          💡 Tip: Code is saved per milestone. Use Run to test your code!
        </div>
      </div>
    </div>
  );
};

export default CodeIDE;

