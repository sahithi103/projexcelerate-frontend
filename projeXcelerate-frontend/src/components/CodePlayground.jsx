import { useState, useEffect } from "react";
import Editor from "@monaco-editor/react";
import axios from "axios";
import toast from "react-hot-toast";

const CodePlayground = ({ milestoneId, language = "javascript", initialCode = "", onSave }) => {
  const [code, setCode] = useState(initialCode);
  const [filename, setFilename] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedSnippets, setSavedSnippets] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    setCode(initialCode);
  }, [initialCode, milestoneId]);

  const handleEditorChange = (value) => {
    setCode(value || "");
  };

  const handleSave = async () => {
    if (!code.trim()) {
      toast.error("Code cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      await axios.post(
        "http://localhost:8000/code-snippets",
        {
          milestone_id: milestoneId,
          language: language,
          code_content: code,
          filename: filename || `${language}_code.${getFileExtension(language)}`
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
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

  const getLanguageName = (lang) => {
    const names = {
      javascript: "JavaScript",
      typescript: "TypeScript",
      python: "Python",
      java: "Java",
      html: "HTML",
      css: "CSS",
      json: "JSON",
      sql: "SQL",
    };
    return names[lang] || lang;
  };

  const defaultCode = {
    javascript: `// Your JavaScript code here
function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet("World"));`,
    python: `# Your Python code here
def greet(name):
    return f"Hello, {name}!"

print(greet("World"))`,
    html: `<!DOCTYPE html>
<html>
<head>
    <title>My Project</title>
</head>
<body>
    <h1>Hello World!</h1>
</body>
</html>`,
    css: `/* Your CSS here */
body {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 20px;
}`,
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 px-3 py-1 rounded-lg">
            <span className="text-white font-semibold text-sm">
              {getLanguageName(language)}
            </span>
          </div>
          <input
            type="text"
            placeholder="Filename (optional)"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="px-3 py-1 rounded text-sm bg-white/20 text-white placeholder-white/70 border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/50"
          />
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving || !code.trim()}
          className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
            isSaving || !code.trim()
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-white text-blue-600 hover:bg-blue-50 transform hover:scale-105"
          }`}
        >
          {isSaving ? "💾 Saving..." : "💾 Save Code"}
        </button>
      </div>

      {/* Editor */}
      <div className="h-[500px] border-t border-gray-200">
        <Editor
          height="100%"
          defaultLanguage={language}
          language={language}
          value={code || defaultCode[language] || ""}
          onChange={handleEditorChange}
          theme="vs-light"
          options={{
            minimap: { enabled: true },
            fontSize: 14,
            wordWrap: "on",
            automaticLayout: true,
            scrollBeyondLastLine: false,
            lineNumbers: "on",
            renderWhitespace: "selection",
          }}
        />
      </div>

      {/* Footer Info */}
      <div className="bg-gray-50 px-4 py-2 border-t border-gray-200">
        <p className="text-xs text-gray-600">
          💡 Tip: Your code is automatically saved to this milestone. You can access it later from the roadmap.
        </p>
      </div>
    </div>
  );
};

export default CodePlayground;

