import { Viewer } from "./components/Viewer";
import "./App.css";

function App() {
  return (
    <div className="marko-app">
      <header className="marko-header">
        <div className="marko-brand">
          <span className="marko-logo-symbol">M</span>
          <span className="marko-title">Marko</span>
        </div>
      </header>
      <main className="marko-main">
        <Viewer />
      </main>
    </div>
  );
}

export default App;
