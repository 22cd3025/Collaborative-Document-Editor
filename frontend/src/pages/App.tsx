import { useState } from "react";

import { AuthScreen } from "../components/AuthScreen";
import { Dashboard } from "../components/Dashboard";
import { EditorWorkspace } from "../components/EditorWorkspace";
import { useAuth } from "../store/auth";

export function App() {
  const user = useAuth((state) => state.user);
  const [documentId, setDocumentId] = useState<string | null>(null);

  if (!user) {
    return <AuthScreen />;
  }

  return documentId ? <EditorWorkspace documentId={documentId} onBack={() => setDocumentId(null)} /> : <Dashboard onOpen={setDocumentId} />;
}

